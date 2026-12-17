import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { getAuthenticatedUser, requireAdmin, requireUser } from "./lib";
import { ensureUsername, refreshAutoUsername } from "./lib/username";
import { isAllowedListingImageUrl } from "./lib/listingImages";

import { resolveRole } from "./lib/roles";
import { relinkByVerifiedEmail } from "./lib/relinkAccount";

/** Server-only (HTTP action / ops). Not callable from the browser. */
export const syncUser = internalMutation({
  args: {
    clerkId: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
    /** Clerk marcó el correo como verificado (permite enlazar cuentas por correo). */
    emailVerified: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const existing =
      (await ctx.db
        .query("users")
        .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
        .unique()) ??
      (await relinkByVerifiedEmail(ctx, {
        clerkId: args.clerkId,
        email: args.email,
        emailVerified: args.emailVerified === true,
      }));

    const email = args.email.trim().toLowerCase();
    const role = resolveRole(email, existing);

    if (existing) {
      await ctx.db.patch(existing._id, {
        email,
        name: args.name ?? existing.name,
        avatarUrl: args.avatarUrl ?? existing.avatarUrl,
        role,
      });
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkId: args.clerkId,
      email,
      name: args.name,
      avatarUrl: args.avatarUrl,
      role,
      createdAt: Date.now(),
    });
  },
});

export const ensureCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const jwtEmail = identity.email?.trim().toLowerCase() || "";
    const existing =
      (await ctx.db
        .query("users")
        .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
        .unique()) ??
      (await relinkByVerifiedEmail(ctx, {
        clerkId: identity.subject,
        email: jwtEmail,
        emailVerified: identity.emailVerified === true,
      }));

    // Prefer JWT email; if missing (common when Clerk JWT template omits it),
    // keep webhook/synced email — never overwrite with a fake @users.clerk.local.
    const email =
      jwtEmail ||
      existing?.email?.trim().toLowerCase() ||
      `${identity.subject.replace(/[^a-zA-Z0-9]/g, "")}@users.clerk.local`;
    const role = resolveRole(email, existing);

    if (existing) {
      const nextName = identity.name?.trim() || existing.name;
      const nextAvatar = identity.pictureUrl?.trim() || existing.avatarUrl;
      if (
        existing.role !== role ||
        existing.email !== email ||
        existing.name !== nextName ||
        existing.avatarUrl !== nextAvatar
      ) {
        await ctx.db.patch(existing._id, {
          email,
          name: nextName,
          avatarUrl: nextAvatar,
          role,
        });
      }
      // Paso 2: admins y Musas tienen página pública /<username>.
      if (!existing.username && (role === "admin" || existing.isMusa)) {
        await ensureUsername(ctx, existing._id);
      }
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      email,
      name: identity.name?.trim() || undefined,
      avatarUrl: identity.pictureUrl?.trim() || undefined,
      role,
      createdAt: Date.now(),
    });
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => getAuthenticatedUser(ctx),
});

export const updateProfile = mutation({
  args: {
    contactPhone: v.optional(v.string()),
    contactInstagram: v.optional(v.string()),
    cityId: v.optional(v.string()),
    name: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const patch: {
      contactPhone?: string;
      contactInstagram?: string;
      cityId?: string;
      name?: string;
    } = {};
    if (args.name !== undefined) {
      const name = args.name.trim();
      if (name.length < 2) throw new Error("Indica tu nombre (mín. 2 caracteres)");
      patch.name = name;
    }
    if (args.contactPhone !== undefined) {
      const phone = args.contactPhone.trim();
      if (phone && phone.length < 7) {
        throw new Error("Teléfono / WhatsApp inválido");
      }
      patch.contactPhone = phone || undefined;
    }
    if (args.contactInstagram !== undefined) {
      const ig = args.contactInstagram.trim().replace(/^@+/, "");
      if (ig && ig.length < 2) {
        throw new Error("Instagram inválido");
      }
      patch.contactInstagram = ig
        ? ig.startsWith("http")
          ? ig
          : `@${ig}`
        : undefined;
    }
    if (args.cityId !== undefined) {
      const cityId = args.cityId.trim();
      patch.cityId = cityId || undefined;
    }
    await ctx.db.patch(user._id, patch);
    // Si su usuario público es automático, se recalcula con su Instagram.
    if (
      patch.contactInstagram !== undefined &&
      patch.contactInstagram !== user.contactInstagram &&
      user.username
    ) {
      await refreshAutoUsername(ctx, user._id);
    }
    return user._id;
  },
});

/** D14: particular | realtor. Does not set realtorVerified (admin-only). */
export const setAccountKind = mutation({
  args: {
    accountKind: v.union(v.literal("particular"), v.literal("realtor")),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (args.accountKind === "particular") {
      await ctx.db.patch(user._id, {
        accountKind: "particular",
        realtorVerified: false,
      });
    } else {
      await ctx.db.patch(user._id, { accountKind: "realtor" });
    }
    return user._id;
  },
});

export const listUsersAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("users").collect();
  },
});

/** Foto de perfil propia (subida con UploadThing). Solo la persona dueña de la cuenta. */
export const setProfilePhoto = mutation({
  args: { url: v.string(), key: v.optional(v.string()) },
  handler: async (ctx, { url, key }) => {
    const user = await requireUser(ctx);
    const clean = url.trim();
    if (clean.startsWith("/") || !isAllowedListingImageUrl(clean)) {
      throw new Error("Sube la foto con el cargador de Musas.");
    }
    await ctx.db.patch(user._id, {
      photoUrl: clean,
      photoKey: key?.trim() || undefined,
    });
    return { previousKey: user.photoKey ?? null };
  },
});

export const removeProfilePhoto = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, { photoUrl: undefined, photoKey: undefined });
    return { previousKey: user.photoKey ?? null };
  },
});

/** Solo operaciones (CLI `convex run`): poner la foto de perfil de un asesor por su usuario. */
export const adminSetProfilePhotoByUsername = internalMutation({
  args: { username: v.string(), url: v.string(), key: v.optional(v.string()) },
  handler: async (ctx, { username, url, key }) => {
    const clean = url.trim();
    if (clean.startsWith("/") || !isAllowedListingImageUrl(clean)) {
      throw new Error("URL de foto no permitida (debe ser de UploadThing).");
    }
    const user = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", username.trim().toLowerCase()))
      .unique();
    if (!user) throw new Error(`No existe el usuario @${username}`);
    await ctx.db.patch(user._id, { photoUrl: clean, photoKey: key?.trim() || undefined });
    return { userId: user._id, name: user.name ?? null };
  },
});
