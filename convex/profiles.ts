import { v } from "convex/values";
import { userAvatarUrl } from "./lib/avatar";
import { internalMutation, mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { getAuthenticatedUser, requireAdmin, requireUser } from "./lib";
import { logAccountChange } from "./lib/roles";
import {
  ensureUsername,
  findByUsername,
  hasPublicProfile,
  refreshAutoUsername,
  setUsername,
  usernameAvailableFor,
  usernameProblem,
  USERNAME_RE,
} from "./lib/username";
import { isRealtorPlanActiveForUser } from "./lib/realtorPlan";

function operationOf(l: Doc<"listings">) {
  return l.operationType ?? "venta";
}

/** Página pública /<username>. null = 404. */
export const getByUsername = query({
  args: { username: v.string() },
  handler: async (ctx, args) => {
    const username = args.username.trim().toLowerCase();
    if (!username) return null;
    const user = await findByUsername(ctx, username);
    if (!user) {
      // Usuario anterior (p. ej. con guiones): redirige al actual.
      const alias = await ctx.db
        .query("usernameAliases")
        .withIndex("by_alias", (q) => q.eq("alias", username))
        .unique();
      const target = alias ? await ctx.db.get(alias.userId) : null;
      if (
        target?.username &&
        target.username !== username &&
        (await hasPublicProfile(ctx, target))
      ) {
        return { redirectTo: target.username };
      }
      return null;
    }
    if (!(await hasPublicProfile(ctx, user))) return null;

    const realtorVerified = await isRealtorPlanActiveForUser(
      ctx,
      user._id,
      user.realtorVerified,
    );
    const all = await ctx.db
      .query("listings")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .collect();
    const published = all
      .filter((l) => l.status === "published")
      .sort((a, b) => b.updatedAt - a.updatedAt);
    const exclusiveActive = all.filter(
      (l) =>
        (l.status === "published" || l.status === "paused") &&
        l.representation === "exclusive_agent",
    ).length;
    const closed = all.filter((l) => l.status === "sold");
    const soldCount = closed.filter((l) => operationOf(l) === "venta").length;
    const rentedCount = closed.filter(
      (l) => operationOf(l) === "alquiler",
    ).length;

    const viewer = await getAuthenticatedUser(ctx);

    return {
      _id: user._id,
      redirectTo: null,
      username,
      name: user.name ?? username,
      avatarUrl: userAvatarUrl(user),
      bio: user.bio,
      zone: user.zone,
      yearsExperience: user.yearsExperience,
      isMusa: user.isMusa === true,
      musaCertifiedAt: user.musaCertifiedAt,
      realtorVerified,
      courses: (user.courses ?? [])
        .slice()
        .sort((a, b) => b.completedAt - a.completedAt),
      contactPhone: user.contactPhone,
      contactInstagram: user.contactInstagram,
      metrics: {
        exclusiveActive,
        published: published.length,
        soldCount,
        rentedCount,
      },
      listings: published.map((l) => ({
        ...l,
        ownerName: user.name ?? username,
        ownerAvatarUrl: userAvatarUrl(user),
        ownerRealtorVerified: realtorVerified,
        ownerIsMusa: user.isMusa === true,
        ownerUsername: username,
      })),
      isSelf: viewer?._id === user._id,
    };
  },
});

/** Datos de perfil público del usuario actual (para Cuenta). */
export const myPublicProfile = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthenticatedUser(ctx);
    if (!user) return null;
    const eligible = await hasPublicProfile(ctx, user);
    return {
      eligible,
      username: user.username ?? null,
      bio: user.bio ?? "",
      zone: user.zone ?? "",
      yearsExperience: user.yearsExperience ?? null,
      isMusa: user.isMusa === true,
    };
  },
});

/** Crea el usuario si la cuenta tiene página y aún no lo tiene. */
export const claimUsername = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    if (!(await hasPublicProfile(ctx, user))) {
      throw new Error("Tu cuenta aún no tiene página pública");
    }
    return await ensureUsername(ctx, user._id);
  },
});

export const updateMyProfile = mutation({
  args: {
    username: v.optional(v.string()),
    bio: v.optional(v.string()),
    zone: v.optional(v.string()),
    yearsExperience: v.optional(v.union(v.number(), v.null())),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (!(await hasPublicProfile(ctx, user))) {
      throw new Error("Tu cuenta aún no tiene página pública");
    }
    const patch: Partial<Doc<"users">> = {};
    if (args.username !== undefined) {
      const u = args.username.trim().toLowerCase();
      const problem = usernameProblem(u);
      if (problem) throw new Error(problem);
      const taken = await findByUsername(ctx, u);
      if (taken && taken._id !== user._id) {
        throw new Error("Ese usuario ya está en uso");
      }
      if (u !== user.username) await setUsername(ctx, user, u, true);
    }
    if (args.bio !== undefined) {
      const bio = args.bio.trim();
      if (bio.length > 600) throw new Error("La bio admite hasta 600 caracteres");
      patch.bio = bio || undefined;
    }
    if (args.zone !== undefined) {
      const zone = args.zone.trim();
      if (zone.length > 80) throw new Error("La zona admite hasta 80 caracteres");
      patch.zone = zone || undefined;
    }
    if (args.yearsExperience !== undefined) {
      const y = args.yearsExperience;
      if (y === null) {
        patch.yearsExperience = undefined;
      } else {
        if (!Number.isInteger(y) || y < 0 || y > 60) {
          throw new Error("Años de experiencia: número entre 0 y 60");
        }
        patch.yearsExperience = y;
      }
    }
    await ctx.db.patch(user._id, patch);
    return user._id;
  },
});

// ——— Admin ———

export const listUsersAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").collect();
    return await Promise.all(
      users.map(async (u) => ({
        _id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        accountKind: u.accountKind ?? null,
        username: u.username ?? null,
        isMusa: u.isMusa === true,
        courses: u.courses ?? [],
        realtorActive: await isRealtorPlanActiveForUser(
          ctx,
          u._id,
          u.realtorVerified,
        ),
        createdAt: u.createdAt,
      })),
    );
  },
});

export const setMusa = mutation({
  args: { userId: v.id("users"), isMusa: v.boolean() },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const target = await ctx.db.get(args.userId);
    if (!target) throw new Error("Usuario no encontrado");
    const now = Date.now();
    await ctx.db.patch(args.userId, {
      isMusa: args.isMusa,
      musaCertifiedAt: args.isMusa ? now : undefined,
      musaCertifiedBy: args.isMusa ? admin._id : undefined,
    });
    await logAccountChange(
      ctx,
      args.userId,
      admin._id,
      "musa",
      args.isMusa ? "Marcada como Musa" : "Musa retirado",
    );
    if (args.isMusa) {
      await ensureUsername(ctx, args.userId);
      await ctx.db.insert("notifications", {
        userId: args.userId,
        title: "Ahora eres Musa ✦",
        body: "El equipo Musas te certificó. Tu sello aparece en tu perfil y en tus inmuebles.",
        kind: "general",
        read: false,
        createdAt: now,
      });
    }
    return args.userId;
  },
});

export const addCourse = mutation({
  args: {
    userId: v.id("users"),
    name: v.string(),
    completedAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const target = await ctx.db.get(args.userId);
    if (!target) throw new Error("Usuario no encontrado");
    const name = args.name.trim();
    if (name.length < 3 || name.length > 120) {
      throw new Error("Nombre del curso: 3 a 120 caracteres");
    }
    const courses = [
      ...(target.courses ?? []),
      { name, completedAt: args.completedAt ?? Date.now() },
    ];
    await ctx.db.patch(args.userId, { courses });
    return courses.length;
  },
});

export const removeCourse = mutation({
  args: { userId: v.id("users"), index: v.number() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const target = await ctx.db.get(args.userId);
    if (!target) throw new Error("Usuario no encontrado");
    const courses = (target.courses ?? []).filter((_, i) => i !== args.index);
    await ctx.db.patch(args.userId, { courses });
    return courses.length;
  },
});

export const adminSetUsername = mutation({
  args: { userId: v.id("users"), username: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const u = args.username.trim().toLowerCase();
    const problem = usernameProblem(u);
    if (problem) throw new Error(problem);
    const taken = await findByUsername(ctx, u);
    if (taken && taken._id !== args.userId) {
      throw new Error("Ese usuario ya está en uso");
    }
    const target = await ctx.db.get(args.userId);
    if (!target) throw new Error("Usuario no encontrado");
    if (u !== target.username) await setUsername(ctx, target, u, true);
    return u;
  },
});

// ——— Reportar perfil ———

export const reportProfile = mutation({
  args: {
    profileUserId: v.id("users"),
    reason: v.union(
      v.literal("no_es_agente"),
      v.literal("suplantacion"),
      v.literal("estafa"),
      v.literal("otro"),
    ),
    details: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    if (!user) throw new Error("Inicia sesión para reportar un perfil");
    if (user._id === args.profileUserId) {
      throw new Error("No puedes reportar tu propio perfil");
    }
    const since = Date.now() - 60 * 60 * 1000;
    const open = await ctx.db
      .query("profileReports")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .collect();
    if (
      open.filter((r) => r.reporterId === user._id && r.createdAt > since)
        .length >= 5
    ) {
      throw new Error("Demasiados reportes. Intenta más tarde.");
    }
    const details = args.details?.trim().slice(0, 500);
    return await ctx.db.insert("profileReports", {
      profileUserId: args.profileUserId,
      reporterId: user._id,
      reason: args.reason,
      details: details || undefined,
      status: "open",
      createdAt: Date.now(),
    });
  },
});

export const listOpenProfileReportsAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const open = await ctx.db
      .query("profileReports")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .collect();
    return await Promise.all(
      open
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(async (r) => {
          const p = await ctx.db.get(r.profileUserId);
          return {
            ...r,
            profileName: p?.name ?? p?.email ?? "—",
            profileUsername: p?.username,
          };
        }),
    );
  },
});

export const setProfileReportStatus = mutation({
  args: {
    id: v.id("profileReports"),
    status: v.union(
      v.literal("open"),
      v.literal("reviewed"),
      v.literal("dismissed"),
    ),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch(args.id, { status: args.status });
    return args.id;
  },
});

/** Cuenta → Perfil público: ¿está libre este usuario? (comprobación en vivo). */
export const checkUsername = query({
  args: { username: v.string() },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    const u = args.username.trim().toLowerCase();
    const problem = usernameProblem(u);
    if (problem) return { ok: false as const, reason: problem };
    if (user?.username === u) return { ok: true as const, reason: "Es tu usuario actual" };
    const free = await usernameAvailableFor(ctx, u, user?._id ?? null);
    return free
      ? { ok: true as const, reason: "Disponible" }
      : { ok: false as const, reason: "Ya está en uso" };
  },
});

/**
 * Migración a usuarios estilo Instagram: asigna usuario a quien tiene página
 * y no lo tiene, y recalcula los automáticos (o los que ya no son válidos).
 * Los editados a mano y válidos no se tocan. El usuario anterior queda como
 * alias para redirigir.
 */
export const migrateUsernames = internalMutation({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    const changes: { from: string | null; to: string | null | undefined }[] =
      [];
    for (const u of users) {
      if (!u.username) {
        if (!(await hasPublicProfile(ctx, u))) continue;
        changes.push({ from: null, to: await ensureUsername(ctx, u._id) });
        continue;
      }
      const invalid = !USERNAME_RE.test(u.username);
      if (invalid && u.usernameIsCustom) {
        await ctx.db.patch(u._id, { usernameIsCustom: false });
      }
      if (u.usernameIsCustom && !invalid) continue;
      const to = await refreshAutoUsername(ctx, u._id);
      if (to !== u.username) changes.push({ from: u.username, to });
    }
    return changes;
  },
});

/**
 * Home → "Conoce a las Musas": asesores con página pública y al menos un
 * inmueble publicado. Musas primero, luego por cantidad de publicados (máx. 8).
 */
export const listFeaturedAgents = query({
  args: {},
  handler: async (ctx) => {
    const published = await ctx.db
      .query("listings")
      .withIndex("by_status", (q) => q.eq("status", "published"))
      .collect();
    const counts = new Map<Doc<"users">["_id"], number>();
    for (const l of published) {
      counts.set(l.ownerId, (counts.get(l.ownerId) ?? 0) + 1);
    }
    // Solo Musas (✦) y agentes verificados con plan activo, tengan o no
    // inmuebles publicados. Los admins sin verificación no aparecen.
    const withUsername = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.gt("username", ""))
      .collect();
    const agents = [];
    for (const user of withUsername) {
      if (!user.username) continue;
      const verified = await isRealtorPlanActiveForUser(
        ctx,
        user._id,
        user.realtorVerified,
      );
      if (user.isMusa !== true && !verified) continue;
      agents.push({
        username: user.username,
        name: user.name ?? user.username,
        avatarUrl: userAvatarUrl(user) ?? null,
        zone: user.zone ?? null,
        isMusa: user.isMusa === true,
        verified,
        listingCount: counts.get(user._id) ?? 0,
      });
    }
    return agents
      .sort(
        (a, b) =>
          Number(b.isMusa) - Number(a.isMusa) ||
          b.listingCount - a.listingCount ||
          Number(b.verified) - Number(a.verified),
      )
      .slice(0, 8);
  },
});
