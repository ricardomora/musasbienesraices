import { UserPublicProfile } from "@/components/dashboard/user-public-profile";

// Client Component con datos de Convex: no puede ser instantánea.
export const instant = false;

export default function Page() {
  return <UserPublicProfile />;
}
