import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import {
  listingIsComplete,
  requireAdmin,
  requireUser,
  uniqueListingSlug,
} from "./lib";
import { userAvatarUrl } from "./lib/avatar";
import { findDuplicateListing } from "./lib/duplicates";
import { assertListingImages } from "./lib/listingImages";
import { operationType, propertyType } from "./lib/propertyTypes";
import { isRealtorPlanActiveForUser } from "./lib/realtorPlan";

function listingOperation(
  l: { operationType?: "venta" | "alquiler" },
): "venta" | "alquiler" {
  return l.operationType ?? "venta";
}

type OwnerCache = Map<
  Id<"users">,
  {
    owner: Doc<"users"> | null;
    realtor: boolean;
    /** Usuario público solo si la cuenta tiene página. */
    username: string | null;
  }
>;

async function enrichPublishedListing(
  ctx: QueryCtx,
  listing: Doc<"listings">,
  ownerCache: OwnerCache,
) {
  let cached = ownerCache.get(listing.ownerId);
  if (!cached) {
    const owner = await ctx.db.get(listing.ownerId);
    const realtor = owner
      ? await isRealtorPlanActiveForUser(
          ctx,
          owner._id,
          owner.realtorVerified,
        )
      : false;
    const hasPage =
      !!owner?.username &&
      (realtor || owner.isMusa === true || owner.role === "admin");
    cached = { owner, realtor, username: hasPage ? owner!.username! : null };
    ownerCache.set(listing.ownerId, cached);
  }
  const { owner, realtor, username } = cached;
  const listingIg = listing.contactInstagram?.trim() || "";
  const ownerIg = owner?.contactInstagram?.trim() || "";
  return {
    ...listing,
    contactInstagram: listingIg || ownerIg || undefined,
    ownerName: owner?.name ?? "Vendedor Musas",
    ownerAvatarUrl: userAvatarUrl(owner),
    ownerAccountKind: owner?.accountKind ?? null,
    ownerRealtorVerified: realtor,
    ownerContactPhone: owner?.contactPhone,
    ownerIsMusa: owner?.isMusa === true,
    ownerUsername: username,
  };
}

export const listPublished = query({
  args: {
    cityId: v.optional(v.string()),
    type: v.optional(propertyType),
    operationType: v.optional(operationType),
    budgetMaxUsd: v.optional(v.number()),
    q: v.optional(v.string()),
    sector: v.optional(v.string()),
    verifiedOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const city =
      args.cityId && args.cityId !== "all" ? args.cityId : undefined;
    let items: Doc<"listings">[];

    if (city) {
      items = await ctx.db
        .query("listings")
        .withIndex("by_city_status", (q) =>
          q.eq("cityId", city).eq("status", "published"),
        )
        .collect();
    } else if (args.type) {
      items = await ctx.db
        .query("listings")
        .withIndex("by_type_status", (q) =>
          q.eq("type", args.type!).eq("status", "published"),
        )
        .collect();
    } else if (args.operationType) {
      items = await ctx.db
        .query("listings")
        .withIndex("by_operation_status", (q) =>
          q.eq("operationType", args.operationType!).eq("status", "published"),
        )
        .collect();
      // Legacy rows without operationType are venta
      if (args.operationType === "venta") {
        const legacy = await ctx.db
          .query("listings")
          .withIndex("by_status", (q) => q.eq("status", "published"))
          .collect();
        const missing = legacy.filter((l) => l.operationType == null);
        const ids = new Set(items.map((i) => i._id));
        for (const row of missing) {
          if (!ids.has(row._id)) items.push(row);
        }
      }
    } else {
      items = await ctx.db
        .query("listings")
        .withIndex("by_status", (q) => q.eq("status", "published"))
        .collect();
    }

    if (args.type && city) {
      items = items.filter((l) => l.type === args.type);
    }
    if (args.operationType && (city || args.type)) {
      items = items.filter(
        (l) => listingOperation(l) === args.operationType,
      );
    }
    if (args.budgetMaxUsd != null) {
      items = items.filter((l) => l.priceUsd <= args.budgetMaxUsd!);
    }
    if (args.verifiedOnly) {
      items = items.filter((l) => l.trustBadge === "musas_reviewed");
    }
    if (args.sector?.trim()) {
      const s = args.sector.trim().toLowerCase();
      items = items.filter((l) =>
        l.neighborhood.toLowerCase().includes(s),
      );
    }
    if (args.q?.trim()) {
      const q = args.q.trim().toLowerCase();
      items = items.filter((l) => {
        const hay = `${l.title} ${l.neighborhood} ${l.description} ${l.cityId}`.toLowerCase();
        return hay.includes(q);
      });
    }

    const sorted = items.sort((a, b) => b.updatedAt - a.updatedAt);
    const ownerCache: OwnerCache = new Map();
    const enriched = await Promise.all(
      sorted.map((listing) =>
        enrichPublishedListing(ctx, listing, ownerCache),
      ),
    );
    // Paso 2: dentro del mismo filtro, los inmuebles de Musas van primero.
    return enriched.sort(
      (a, b) => Number(b.ownerIsMusa) - Number(a.ownerIsMusa),
    );
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const listing = await ctx.db
      .query("listings")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
    if (!listing) return null;

    const identity = await ctx.auth.getUserIdentity();
    let isOwner = false;
    if (identity) {
      const user = await ctx.db
        .query("users")
        .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
        .unique();
      isOwner = !!user && user._id === listing.ownerId;
    }

    if (listing.status !== "published" && !isOwner) {
      return null;
    }

    const enriched = await enrichPublishedListing(ctx, listing, new Map());
    return { ...enriched, isOwner };
  },
});

export const myListings = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return [];
    return await ctx.db
      .query("listings")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .collect();
  },
});

export const getMine = query({
  args: { id: v.id("listings") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return null;
    const listing = await ctx.db.get(args.id);
    if (!listing || listing.ownerId !== user._id) return null;
    return listing;
  },
});

export const createDraft = mutation({
  args: {
    type: propertyType,
    operationType: v.optional(operationType),
    cityId: v.string(),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const now = Date.now();
    const slug = await uniqueListingSlug(ctx, args.title);
    return await ctx.db.insert("listings", {
      ownerId: user._id,
      status: "draft",
      type: args.type,
      operationType: args.operationType ?? "venta",
      cityId: args.cityId,
      neighborhood: "",
      title: args.title.trim(),
      slug,
      priceUsd: 0,
      administrationUsd: 0,
      beds: 0,
      baths: 0,
      areaM2: 0,
      description: "",
      features: [],
      images: [],
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const updateListing = mutation({
  args: {
    id: v.id("listings"),
    type: v.optional(propertyType),
    operationType: v.optional(operationType),
    cityId: v.optional(v.string()),
    neighborhood: v.optional(v.string()),
    title: v.optional(v.string()),
    badge: v.optional(v.string()),
    priceUsd: v.optional(v.number()),
    administrationUsd: v.optional(v.number()),
    beds: v.optional(v.number()),
    baths: v.optional(v.number()),
    areaM2: v.optional(v.number()),
    lotM2: v.optional(v.number()),
    description: v.optional(v.string()),
    features: v.optional(v.array(v.string())),
    images: v.optional(v.array(v.string())),
    alt: v.optional(v.string()),
    contactWhatsapp: v.optional(v.string()),
    contactInstagram: v.optional(v.string()),
    lat: v.optional(v.number()),
    lng: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const listing = await ctx.db.get(args.id);
    if (!listing || listing.ownerId !== user._id) {
      throw new Error("Forbidden");
    }

    const patch: Record<string, unknown> = { updatedAt: Date.now() };
    const fields = [
      "type",
      "operationType",
      "cityId",
      "neighborhood",
      "title",
      "badge",
      "priceUsd",
      "administrationUsd",
      "beds",
      "baths",
      "areaM2",
      "lotM2",
      "description",
      "features",
      "images",
      "alt",
      "contactWhatsapp",
      "contactInstagram",
      "lat",
      "lng",
    ] as const;

    for (const key of fields) {
      if (args[key] !== undefined) patch[key] = args[key];
    }

    if (args.images !== undefined) {
      assertListingImages(args.images);
    }

    if (typeof args.title === "string" && args.title.trim() !== listing.title) {
      patch.slug = await uniqueListingSlug(ctx, args.title, listing._id);
    }

    await ctx.db.patch(args.id, patch);

    // §10.3: solo cuenta como cambio de precio una vez que la ficha se publicó
    // (los ajustes del borrador no son historia para el comprador).
    if (
      typeof args.priceUsd === "number" &&
      args.priceUsd !== listing.priceUsd &&
      listing.status !== "draft" &&
      listing.priceUsd > 0
    ) {
      await ctx.db.insert("priceChanges", {
        listingId: args.id,
        fromUsd: listing.priceUsd,
        toUsd: args.priceUsd,
        changedAt: Date.now(),
      });
    }
    return args.id;
  },
});

/** §10.3: cambios de precio de una ficha visible, del más reciente al más viejo. */
export const priceHistory = query({
  args: { listingId: v.id("listings") },
  handler: async (ctx, args) => {
    const listing = await ctx.db.get(args.listingId);
    if (!listing) return [];
    if (listing.status !== "published") {
      const identity = await ctx.auth.getUserIdentity();
      const user = identity
        ? await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
            .unique()
        : null;
      if (!user || user._id !== listing.ownerId) return [];
    }
    const rows = await ctx.db
      .query("priceChanges")
      .withIndex("by_listing", (q) => q.eq("listingId", args.listingId))
      .collect();
    return rows
      .sort((a, b) => b.changedAt - a.changedAt)
      .map((r) => ({
        _id: r._id,
        fromUsd: r.fromUsd,
        toUsd: r.toUsd,
        changedAt: r.changedAt,
      }));
  },
});

/** §10.2: antes de publicar, ¿ya existe este inmueble publicado por otra persona? */
export const checkDuplicate = query({
  args: { id: v.id("listings") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const listing = await ctx.db.get(args.id);
    if (!listing || listing.ownerId !== user._id) return null;
    const dup = await findDuplicateListing(ctx, listing);
    return dup ? duplicateSummary(dup) : null;
  },
});

function duplicateSummary(dup: Doc<"listings">) {
  return {
    _id: dup._id,
    slug: dup.slug,
    title: dup.title,
    neighborhood: dup.neighborhood,
    priceUsd: dup.priceUsd,
    operationType: dup.operationType ?? "venta",
    image: dup.images[0] ?? null,
    status: dup.status,
  };
}

export const publishListing = mutation({
  args: {
    id: v.id("listings"),
    /** §10.2: declaración obligatoria al publicar. */
    representation: v.optional(
      v.union(v.literal("owner"), v.literal("exclusive_agent")),
    ),
    declared: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const listing = await ctx.db.get(args.id);
    if (!listing || listing.ownerId !== user._id) {
      throw new Error("Forbidden");
    }
    if (!listingIsComplete(listing)) {
      throw new Error(
        "Completa fotos, pin en el mapa, precio, condominio (0 si no aplica), m² y descripción (mín. 40 caracteres) antes de publicar.",
      );
    }
    if (!args.declared || !args.representation) {
      throw new Error(
        "Confirma que eres el propietario o que tienes la exclusiva autorizada.",
      );
    }
    const expected =
      user.accountKind === "realtor" ? "exclusive_agent" : "owner";
    if (args.representation !== expected) {
      throw new Error("La declaración no corresponde a tu tipo de cuenta.");
    }
    const dup = await findDuplicateListing(ctx, listing);
    if (dup) {
      throw new ConvexError({
        code: "DUPLICATE",
        message: "Este inmueble ya está publicado en Musas.",
        listing: duplicateSummary(dup),
      });
    }
    const now = Date.now();
    await ctx.db.patch(args.id, {
      status: "published",
      // Soft trust: visible now; admin can later mark musas_reviewed.
      trustBadge: listing.trustBadge ?? "none",
      representation: args.representation,
      exclusiveDeclaredAt: now,
      updatedAt: now,
    });
    return args.id;
  },
});

export const setTrustBadge = mutation({
  args: {
    id: v.id("listings"),
    trustBadge: v.union(v.literal("none"), v.literal("musas_reviewed")),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const listing = await ctx.db.get(args.id);
    if (!listing) throw new Error("Not found");

    const now = Date.now();
    await ctx.db.patch(args.id, {
      trustBadge: args.trustBadge,
      reviewedAt: args.trustBadge === "musas_reviewed" ? now : undefined,
      reviewedBy: args.trustBadge === "musas_reviewed" ? admin._id : undefined,
      updatedAt: now,
    });
    return args.id;
  },
});

export const setListingStatus = mutation({
  args: {
    id: v.id("listings"),
    status: v.union(
      v.literal("draft"),
      v.literal("published"),
      v.literal("paused"),
      v.literal("sold"),
    ),
    reason: v.optional(v.string()),
    soldPriceUsd: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const listing = await ctx.db.get(args.id);
    if (!listing) throw new Error("Not found");

    const isOwner = listing.ownerId === user._id;
    const isAdmin = user.role === "admin";
    if (!isOwner && !isAdmin) throw new Error("Forbidden");

    if (args.status === "published" && isOwner && !listingIsComplete(listing)) {
      throw new Error("Ficha incompleta");
    }

    const now = Date.now();
    const reason = args.reason?.trim() ?? "";

    if (
      isOwner &&
      (args.status === "paused" || args.status === "sold") &&
      reason.length < 5
    ) {
      throw new Error("Indica el motivo (mín. 5 caracteres)");
    }
    if (args.status === "sold") {
      const price = args.soldPriceUsd;
      if (
        isOwner &&
        (typeof price !== "number" || !Number.isFinite(price) || price <= 0)
      ) {
        throw new Error("Indica el monto de cierre en USD");
      }
    }

    await ctx.db.patch(args.id, {
      status: args.status,
      statusReason:
        args.status === "paused" || args.status === "sold"
          ? reason || (isAdmin ? "Acción admin" : reason)
          : undefined,
      soldPriceUsd:
        args.status === "sold" ? args.soldPriceUsd : undefined,
      statusChangedAt: now,
      updatedAt: now,
    });
    return args.id;
  },
});

export const listAllAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("listings").collect();
  },
});
