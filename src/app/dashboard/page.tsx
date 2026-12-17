import { UserOverview } from "@/components/dashboard/user-overview";

// Client Component con datos de Convex: no puede ser instantánea.
export const instant = false;

export default function Page() {
  return <UserOverview />;
}
