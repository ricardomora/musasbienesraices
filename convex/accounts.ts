import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { requireAdmin } from "./lib";
import { userAvatarUrl } from "./lib/avatar";
import { findActiveRealtorPlan, listUserRealtorRequests } from "./lib/realtorPlan";
import { isEnvAdminEmail, logAccountChange } from "./lib/roles";
import { ensureUsername } from "./lib/username";

/**
 * Admin → Cuentas: todas las cuentas registradas, su rol, tipo, sellos y plan.
 * Las acciones (admin, tipo de cuenta, plan de cortesía) quedan en accountChanges.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

async function accountSummary(
  ctx: Parameters<typeof findActiveRealtorPlan>[0],
  u: Doc<"users">,
  listingCounts: Map<Id<"users">, { total: number; published: number }>,
) {
  const plan = await findActiveRealtorPlan(ctx, u._id);
  const counts = listingCounts.get(u._id) ?? { total: 0, published: 0 };
  return {
    _id: u._id,
    name: u.name ?? null,
    email: u.email,
    avatarUrl: userAvatarUrl(u) ?? null,
    role: u.role,
    /** true = admin fijo por ADMIN_EMAILS (no se quita desde el panel). */
    envAdmin: isEnvAdminEmail(u.email),
    accountKind: u.accountKind ?? null,
    username: u.username ?? null,
    isMusa: u.isMusa === true,
    realtorVerified: u.realtorVerified === true,
    /** Sello visible: verificado + plan vigente. */
    realtorActive: u.realtorVerified === true && plan != null,
    planEndsAt: plan?.periodEndsAt ?? null,
    planCourtesy: plan?.courtesy === true,
    listingsTotal: counts.total,
    listingsPublished: counts.published,
    createdAt: u.createdAt,
  };
}

export const listAccounts = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const [users, listings] = await Promise.all([
      ctx.db.query("users").collect(),
      ctx.db.query("listings").collect(),
    ]);
    const counts = new Map<Id<"users">, { total: number; published: number }>();
    for (const l of listings) {
      const c = counts.get(l.ownerId) ?? { total: 0, published: 0 };
      c.total += 1;
      if (l.status === "published") c.published += 1;
      counts.set(l.ownerId, c);
    }
    const rows = await Promise.all(
      users.map((u) => accountSummary(ctx, u, counts)),
    );
    return rows.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const getAccount = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const me = await requireAdmin(ctx);
    const u = await ctx.db.get(userId);
    if (!u) return null;

    const listings = await ctx.db
      .query("listings")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .collect();
    const counts = new Map([
      [
        userId,
        {
          total: listings.length,
          published: listings.filter((l) => l.status === "published").length,
        },
      ],
    ]);
    const summary = await accountSummary(ctx, u, counts);

    const realtorRequests = (await listUserRealtorRequests(ctx, userId)).sort(
      (a, b) => b.createdAt - a.createdAt,
    );
    const preferential = await ctx.db
      .query("preferentialRequests")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const profileReports = await ctx.db
      .query("profileReports")
      .withIndex("by_profile", (q) => q.eq("profileUserId", userId))
      .collect();
    const changes = await ctx.db
      .query("accountChanges")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const changesWithAdmin = await Promise.all(
      changes
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 30)
        .map(async (c) => {
          const admin = await ctx.db.get(c.adminId);
          return { ...c, adminName: admin?.name ?? admin?.email ?? "—" };
        }),
    );

    return {
      ...summary,
      isMe: me._id === userId,
      contactPhone: u.contactPhone ?? null,
      contactInstagram: u.contactInstagram ?? null,
      zone: u.zone ?? null,
      courses: u.courses ?? [],
      listings: listings
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map((l) => ({
          _id: l._id,
          title: l.title,
          slug: l.slug,
          status: l.status,
          reviewed: l.trustBadge === "musas_reviewed",
        })),
      realtorRequests: realtorRequests.map((r) => ({
        _id: r._id,
        status: r.status,
        planKey: r.planKey,
        billingPeriod: r.billingPeriod ?? null,
        courtesy: r.courtesy === true,
        periodEndsAt: r.periodEndsAt ?? null,
        createdAt: r.createdAt,
      })),
      preferentialCount: preferential.length,
      openProfileReports: profileReports.filter((r) => r.status === "open")
        .length,
      changes: changesWithAdmin,
    };
  },
});

async function countAdmins(ctx: MutationCtx) {
  const users = await ctx.db.query("users").collect();
  return users.filter((u) => u.role === "admin").length;
}

export const setAdmin = mutation({
  args: { userId: v.id("users"), admin: v.boolean() },
  handler: async (ctx, { userId, admin }) => {
    const me = await requireAdmin(ctx);
    const target = await ctx.db.get(userId);
    if (!target) throw new Error("Cuenta no encontrada");

    if (admin) {
      if (target.role === "admin") return userId;
      await ctx.db.patch(userId, {
        role: "admin",
        adminGrantedAt: Date.now(),
        adminGrantedBy: me._id,
      });
      await ensureUsername(ctx, userId);
      await logAccountChange(ctx, userId, me._id, "admin_granted", "Ahora es admin");
      return userId;
    }

    if (target.role !== "admin") return userId;
    if (userId === me._id) {
      throw new Error("No puedes quitarte el admin a ti mismo.");
    }
    if (isEnvAdminEmail(target.email)) {
      throw new Error(
        "Es admin fijo (ADMIN_EMAILS en Convex). Quita su correo de esa variable para retirarlo.",
      );
    }
    if ((await countAdmins(ctx)) <= 1) {
      throw new Error("Musas tiene que quedar con al menos un admin.");
    }
    await ctx.db.patch(userId, {
      role: "user",
      adminGrantedAt: undefined,
      adminGrantedBy: undefined,
    });
    await logAccountChange(ctx, userId, me._id, "admin_revoked", "Ya no es admin");
    return userId;
  },
});

export const setAccountKind = mutation({
  args: {
    userId: v.id("users"),
    accountKind: v.union(v.literal("particular"), v.literal("realtor")),
  },
  handler: async (ctx, { userId, accountKind }) => {
    const me = await requireAdmin(ctx);
    const target = await ctx.db.get(userId);
    if (!target) throw new Error("Cuenta no encontrada");
    if (target.accountKind === accountKind) return userId;
    // Igual que el cambio que hace la persona: particular pierde el verificado.
    await ctx.db.patch(
      userId,
      accountKind === "particular"
        ? { accountKind, realtorVerified: false }
        : { accountKind },
    );
    await logAccountChange(
      ctx,
      userId,
      me._id,
      "account_kind",
      accountKind === "realtor" ? "Tipo de cuenta: realtor" : "Tipo de cuenta: particular",
    );
    return userId;
  },
});

/**
 * Plan de cortesía: activa el Plan Agente sin pago hasta la fecha elegida,
 * marca la cuenta como realtor verificado y le avisa con una notificación.
 */
export const grantCourtesyPlan = mutation({
  args: { userId: v.id("users"), endsAt: v.number() },
  handler: async (ctx, { userId, endsAt }) => {
    const me = await requireAdmin(ctx);
    const target = await ctx.db.get(userId);
    if (!target) throw new Error("Cuenta no encontrada");
    const now = Date.now();
    if (!Number.isFinite(endsAt) || endsAt < now + DAY_MS / 2) {
      throw new Error("Elige una fecha de vencimiento futura.");
    }
    if (endsAt > now + 3 * 366 * DAY_MS) {
      throw new Error("La cortesía puede durar como máximo 3 años.");
    }

    const active = await findActiveRealtorPlan(ctx, userId, now);
    if (active) {
      await ctx.db.patch(active._id, {
        periodEndsAt: endsAt,
        courtesy: true,
        adminNote: "Plan de cortesía (fecha ajustada desde Cuentas)",
        reviewedBy: me._id,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("realtorSubscriptionRequests", {
        userId,
        planKey: "plan1",
        notes: "Plan de cortesía otorgado desde el panel admin",
        contactEmail: target.email,
        status: "approved",
        paymentApprovedAt: now,
        periodEndsAt: endsAt,
        courtesy: true,
        adminNote: "Plan de cortesía",
        reviewedBy: me._id,
        createdAt: now,
        updatedAt: now,
      });
    }

    await ctx.db.patch(userId, {
      accountKind: "realtor",
      realtorVerified: true,
      realtorVerifiedAt: now,
      realtorVerifiedBy: me._id,
    });
    await ensureUsername(ctx, userId);

    const endsLabel = new Date(endsAt).toLocaleDateString("es-VE");
    await ctx.db.insert("notifications", {
      userId,
      title: "Plan Agente activado",
      body: `El equipo Musas te activó el Plan Agente de cortesía. Eres Agente verificado hasta el ${endsLabel}.`,
      kind: "realtor_approved",
      read: false,
      createdAt: now,
    });
    await logAccountChange(
      ctx,
      userId,
      me._id,
      "courtesy_plan",
      `Plan de cortesía hasta el ${endsLabel}`,
    );
    return userId;
  },
});

/** Termina hoy el plan vigente (pagado o de cortesía). */
export const endActivePlan = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const me = await requireAdmin(ctx);
    const now = Date.now();
    const active = await findActiveRealtorPlan(ctx, userId, now);
    if (!active) throw new Error("La cuenta no tiene un plan vigente.");
    await ctx.db.patch(active._id, {
      periodEndsAt: now,
      adminNote: "Plan terminado desde Cuentas",
      reviewedBy: me._id,
      updatedAt: now,
    });
    await logAccountChange(ctx, userId, me._id, "plan_ended", "Plan terminado hoy");
    return userId;
  },
});
