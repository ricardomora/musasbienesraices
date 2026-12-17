import { redirect } from "next/navigation";

// Solo redirige; no hay UI que validar como navegación instantánea.
export const instant = false;

/** "Asesores y niveles" ahora vive dentro de Cuentas. */
export default function Page() {
  redirect("/admin/cuentas");
}
