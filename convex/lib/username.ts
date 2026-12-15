import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { slugify } from "../lib";
import { isRealtorPlanActiveForUser } from "./realtorPlan";

/**
 * Rutas de primer nivel de la app (y algunas comunes) que no pueden ser
 * usuario, porque /<username> vive en la raíz.
 */
export const RESERVED_USERNAMES = new Set([
  "admin",
  "api",
  "ayuda",
  "dashboard",
  "inmuebles",
  "landing",
  "mapa",
  "preferencial",
  "publicar",
  "sign-in",
  "sign-up",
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
  "favicon-ico",
  "robots-txt",
  "sitemap-xml",
  "manifest",
  "static",
  "_next",
]);

export const USERNAME_RE = /^[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]$/;

/** Mensaje de error o null si el usuario es válido. */
export function usernameProblem(raw: string): string | null {
  const u = raw.trim().toLowerCase();
  if (u.length < 3 || u.length > 30) {
    return "El usuario debe tener entre 3 y 30 caracteres";
  }
  if (!USERNAME_RE.test(u) || u.includes("--")) {
    return "Usa solo letras minúsculas, números y guiones (sin guion al inicio o al final)";
  }
  if (RESERVED_USERNAMES.has(u)) return "Ese usuario está reservado";
  return null;
}

export async function findByUsername(ctx: QueryCtx | MutationCtx, u: string) {
  return await ctx.db
    .query("users")
    .withIndex("by_username", (q) => q.eq("username", u))
    .unique();
}

/** maria-perez, maria-perez-2, … a partir del nombre (o del email). */
export async function generateUniqueUsername(
  ctx: MutationCtx,
  user: Doc<"users">,
) {
  const source = user.name?.trim() || user.email.split("@")[0] || "agente";
  let base = slugify(source).slice(0, 26).replace(/-+$/, "");
  if (base.length < 3) base = `agente-${base}`.replace(/-+$/, "");
  if (RESERVED_USERNAMES.has(base)) base = `${base}-musas`;
  for (let n = 1; n < 500; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`;
    if (usernameProblem(candidate)) continue;
    const taken = await findByUsername(ctx, candidate);
    if (!taken || taken._id === user._id) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

/** Asigna usuario si aún no tiene. Devuelve el usuario final. */
export async function ensureUsername(ctx: MutationCtx, userId: Id<"users">) {
  const user = await ctx.db.get(userId);
  if (!user) return null;
  if (user.username) return user.username;
  const username = await generateUniqueUsername(ctx, user);
  await ctx.db.patch(userId, { username });
  return username;
}

/** Quién tiene página pública: agente verificado (plan activo), Musa o admin. */
export async function hasPublicProfile(
  ctx: QueryCtx | MutationCtx,
  user: Doc<"users">,
) {
  if (user.isMusa === true || user.role === "admin") return true;
  return await isRealtorPlanActiveForUser(ctx, user._id, user.realtorVerified);
}
