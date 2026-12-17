import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

/**
 * Cambio de instancia de Clerk (desarrollo → producción): la misma persona
 * vuelve con otro `clerkId`. Si no hay usuario con ese `clerkId` pero sí uno
 * con el mismo correo **verificado**, se le pasa el `clerkId` nuevo y conserva
 * sus inmuebles, favoritos, preguntas, nivel Musa y perfil.
 *
 * Solo con correo verificado por Clerk: si no, cualquiera podría registrarse
 * con el correo de otra persona y quedarse con su cuenta.
 */
export async function relinkByVerifiedEmail(
  ctx: MutationCtx,
  args: { clerkId: string; email: string; emailVerified: boolean },
): Promise<Doc<"users"> | null> {
  if (!args.emailVerified) return null;
  const email = args.email.trim().toLowerCase();
  if (!email || email.endsWith("@users.clerk.local")) return null;

  const candidates = (
    await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .collect()
  ).filter((u) => u.clerkId !== args.clerkId);
  if (candidates.length === 0) return null;

  // Si por algún motivo hay varias filas con el mismo correo, se queda la más
  // antigua (la cuenta original); las demás no se tocan.
  const target = candidates.reduce((a, b) =>
    a._creationTime <= b._creationTime ? a : b,
  );

  await ctx.db.patch(target._id, {
    clerkId: args.clerkId,
    previousClerkIds: [...(target.previousClerkIds ?? []), target.clerkId],
  });
  return (await ctx.db.get(target._id))!;
}
