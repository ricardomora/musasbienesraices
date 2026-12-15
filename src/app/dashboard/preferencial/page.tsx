import { redirect } from "next/navigation";

// Solo redirige; no hay UI que validar como navegación instantánea.
export const instant = false;

/** Preferencial vive por ficha en Editar inmueble. */
export default function DashboardPreferencialRedirect() {
  redirect("/dashboard/inmuebles");
}
