import { Suspense, type ReactNode } from "react";
import { AdminGate } from "@/components/auth/admin-gate";
import { AdminShell } from "@/components/admin/admin-shell";

export const instant = false;

/** Menú lateral + una página por sección (Resumen, Reportes, Por revisar…). */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AdminGate>
        <AdminShell>{children}</AdminShell>
      </AdminGate>
    </Suspense>
  );
}
