import type { Doc } from "../_generated/dataModel";

/** Foto que se muestra del usuario: la que subió en Musas y, si no, la de su cuenta (Clerk/Google). */
export function userAvatarUrl(
  user: Pick<Doc<"users">, "photoUrl" | "avatarUrl"> | null | undefined,
): string | undefined {
  return user?.photoUrl || user?.avatarUrl || undefined;
}
