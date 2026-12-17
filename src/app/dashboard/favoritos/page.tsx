import { UserFavorites } from "@/components/dashboard/user-favorites";

// Client Component con datos de Convex: no puede ser instantánea.
export const instant = false;

export default function Page() {
  return <UserFavorites />;
}
