import { redirect } from "next/navigation";

// Solo redirige; no hay UI que validar como navegación instantánea.
export const instant = false;

/** Suscripciones vive dentro de /dashboard/cuenta. */
export default function DashboardSuscripcionesPage() {
  redirect("/dashboard/cuenta#plan-agente");
}
