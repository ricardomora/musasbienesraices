import { AdminAccountDetail } from "@/components/admin/admin-accounts";

// Client Component con datos de Convex: no puede ser instantánea.
export const instant = false;

export default function Page() {
  return <AdminAccountDetail />;
}
