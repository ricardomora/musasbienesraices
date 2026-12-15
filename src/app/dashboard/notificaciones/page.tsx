import DashboardNotificacionesPage from "./notificaciones-client";

// La página es un Client Component (datos de Convex/Clerk en el cliente) y no puede
// renderizar instantáneamente en una navegación; `instant` no se puede exportar
// desde un archivo "use client", por eso vive en este wrapper de servidor.
export const instant = false;

export default function Page() {
  return <DashboardNotificacionesPage />;
}
