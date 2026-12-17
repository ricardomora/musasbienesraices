import { Suspense, type ReactNode } from "react";
import { AuthGate } from "@/components/auth-gate";
import { UserShell } from "@/components/dashboard/user-shell";
import { BackendGate } from "@/components/system/backend-gate";

export const instant = false;

/** Mi panel: menú lateral (Resumen, Mis inmuebles, Preguntas…) + contenido. */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AuthGate>
        <BackendGate feature="tu panel">
          <UserShell>{children}</UserShell>
        </BackendGate>
      </AuthGate>
    </Suspense>
  );
}
