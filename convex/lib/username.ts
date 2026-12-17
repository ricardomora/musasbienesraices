import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { isRealtorPlanActiveForUser } from "./realtorPlan";

/**
 * Rutas de primer nivel de la app (y algunas comunes) que no pueden ser
 * usuario, porque /<usuario> vive en la raíz.
 */
export const RESERVED_USERNAMES = new Set([
  "admin",
  "api",
  "ayuda",
  "terminos",
  "privacidad",
  "dashboard",
  "inmuebles",
  "landing",
  "mapa",
  "preferencial",
  "publicar",
  "sign-in",
  "sign-up",
  "signin",
  "signup",
  "suscripciones",
  "perfil",
  "perfiles",
  "musas",
  "musa",
  "cuenta",
  "login",
  "logout",
  "registro",
  "buscar",
  "explorar",
  "contacto",
  "terminos",
  "privacidad",
  "manifest",
  "static",
  "_next",
]);

/**
 * Estilo Instagram: a-z, 0-9, punto y guion bajo; 3 a 30 caracteres; sin
 * punto al inicio ni al final ni dos puntos seguidos.
 */
export const USERNAME_RE = /^(?!\.)(?!.*\.\.)(?!.*\.$)[a-z0-9._]{3,30}$/;

/** Para que /foo.jpg o /robots.txt nunca sean un perfil. */
const FILE_LIKE = /\.(jpe?g|png|gif|webp|avif|svg|ico|js|css|txt|xml|json|html?|map|webmanifest)$/;

/** Mensaje de error o null si el usuario es válido. */
export function usernameProblem(raw: string): string | null {
  const u = raw.trim().toLowerCase();
  if (u.length < 3 || u.length > 30) {
    return "El usuario debe tener entre 3 y 30 caracteres";
  }
  if (!USERNAME_RE.test(u)) {
    return "Usa letras minúsculas, números, punto o guion bajo (sin punto al inicio o al final, ni dos seguidos)";
  }
  if (RESERVED_USERNAMES.has(u) || FILE_LIKE.test(u)) {
    return "Ese usuario está reservado";
  }
  return null;
}

/** "@Maria.Perez", "https://instagram.com/maria.perez/" → "maria.perez" (o null). */
export function instagramHandle(raw: string | undefined | null): string | null {
  const t = raw?.trim();
  if (!t) return null;
  let handle = t;
  if (/^https?:\/\//i.test(t) || /instagram\.com\//i.test(t)) {
    const m = t.match(/instagram\.com\/([^/?#]+)/i);
    if (!m) return null;
    handle = m[1];
  }
  handle = handle.replace(/^@+/, "").toLowerCase();
  return USERNAME_RE.test(handle) ? handle : null;
}

/** "Ricardo Mora Uzcátegui" → "ricardomorauzcategui" (máx. 26 para el número). */
export function nameToUsernameBase(source: string): string {
  return source
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 26);
}

export async function findByUsername(ctx: QueryCtx | MutationCtx, u: string) {
  return await ctx.db
    .query("users")
    .withIndex("by_username", (q) => q.eq("username", u))
    .unique();
}

/** Libre para este usuario: válido, no reservado y no lo usa otra cuenta. */
export async function usernameAvailableFor(
  ctx: QueryCtx | MutationCtx,
  u: string,
  userId: Id<"users"> | null,
) {
  if (usernameProblem(u)) return false;
  const taken = await findByUsername(ctx, u);
  return !taken || taken._id === userId;
}

/**
 * Regla automática:
 * 1. su Instagram, si está libre;
 * 2. nombre y apellido pegados, sin acentos (ricardomora);
 * 3. si está ocupado, con número (ricardomora2, ricardomora3…).
 */
export async function generateUniqueUsername(
  ctx: MutationCtx,
  user: Doc<"users">,
) {
  const ig = instagramHandle(user.contactInstagram);
  if (ig && (await usernameAvailableFor(ctx, ig, user._id))) return ig;

  let base = nameToUsernameBase(
    user.name?.trim() || user.email.split("@")[0] || "agente",
  );
  if (base.length < 3) base = `agente${base}`;
  if (RESERVED_USERNAMES.has(base)) base = `${base}musas`;
  for (let n = 1; n < 1000; n++) {
    const candidate = n === 1 ? base : `${base}${n}`;
    if (await usernameAvailableFor(ctx, candidate, user._id)) return candidate;
  }
  return `${base}${Date.now().toString(36)}`.slice(0, 30);
}

/**
 * Cambia el usuario y guarda el anterior como alias, para que los enlaces
 * viejos (p. ej. con guiones) redirijan al nuevo.
 */
export async function setUsername(
  ctx: MutationCtx,
  user: Doc<"users">,
  next: string,
  isCustom: boolean,
) {
  const prev = user.username;
  await ctx.db.patch(user._id, { username: next, usernameIsCustom: isCustom });
  if (prev && prev !== next) {
    const existing = await ctx.db
      .query("usernameAliases")
      .withIndex("by_alias", (q) => q.eq("alias", prev))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { userId: user._id });
    } else {
      await ctx.db.insert("usernameAliases", {
        alias: prev,
        userId: user._id,
        createdAt: Date.now(),
      });
    }
  }
  return next;
}

/** Asigna usuario automático si aún no tiene. */
export async function ensureUsername(ctx: MutationCtx, userId: Id<"users">) {
  const user = await ctx.db.get(userId);
  if (!user) return null;
  if (user.username) return user.username;
  const username = await generateUniqueUsername(ctx, user);
  return await setUsername(ctx, user, username, false);
}

/**
 * Si el usuario nunca lo editó a mano, lo recalcula con la regla automática
 * (p. ej. después de guardar su Instagram). Si lo editó, no lo toca.
 */
export async function refreshAutoUsername(
  ctx: MutationCtx,
  userId: Id<"users">,
) {
  const user = await ctx.db.get(userId);
  if (!user || !user.username || user.usernameIsCustom) return user?.username;
  const next = await generateUniqueUsername(ctx, user);
  if (next === user.username) return next;
  return await setUsername(ctx, user, next, false);
}

/** Quién tiene página pública: agente verificado (plan activo), Musa o admin. */
export async function hasPublicProfile(
  ctx: QueryCtx | MutationCtx,
  user: Doc<"users">,
) {
  if (user.isMusa === true || user.role === "admin") return true;
  return await isRealtorPlanActiveForUser(ctx, user._id, user.realtorVerified);
}
