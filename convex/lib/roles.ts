import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

/** Admins fijos: los correos de ADMIN_EMAILS (variables de Convex). */
export function isEnvAdminEmail(email: string | undefined | null) {
  return !!email && ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

/**
 * Rol al iniciar sesión: admin si el correo está en ADMIN_EMAILS o si un admin
 * lo nombró desde el panel (adminGrantedAt). Si no, usuario normal.
 */
export function resolveRole(
  email: string,
  existing?: Pick<Doc<"users">, "adminGrantedAt"> | null,
): "user" | "admin" {
  if (isEnvAdminEmail(email)) return "admin";
  return existing?.adminGrantedAt != null ? "admin" : "user";
}

export type AccountChangeAction =
  | "admin_granted"
  | "admin_revoked"
  | "account_kind"
  | "courtesy_plan"
  | "plan_ended"
  | "verified"
  | "musa";

/** Historial de cambios hechos por admins sobre una cuenta. */
export async function logAccountChange(
  ctx: MutationCtx,
  userId: Id<"users">,
  adminId: Id<"users">,
  action: AccountChangeAction,
  detail: string,
) {
  await ctx.db.insert("accountChanges", {
    userId,
    adminId,
    action,
    detail,
    createdAt: Date.now(),
  });
}
