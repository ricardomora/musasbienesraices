import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { fetchQuery } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";
import { BACKEND_CONFIGURED } from "@/lib/backend";
import { ProfileView } from "@/components/profiles/profile-view";

type Props = { params: Promise<{ username: string }> };

export const metadata: Metadata = {
  title: "Perfil",
  description: "Perfil de agente en Musas: inmuebles, formación y contacto.",
};

/**
 * Página pública de agentes verificados, Musas y admins.
 * Las rutas estáticas de primer nivel (/mapa, /publicar…) tienen prioridad
 * sobre este segmento dinámico, y esos nombres están reservados como usuario
 * (convex/lib/username.ts).
 */
export const instant = false;

/** Usuarios actuales (estilo Instagram) y anteriores con guion, que redirigen. */
const USERNAME_SHAPE = /^[a-z0-9._-]{3,30}$/;

async function ProfileBody({ params }: Props) {
  const { username: raw } = await params;
  const username = decodeURIComponent(raw).toLowerCase();
  if (!BACKEND_CONFIGURED || !USERNAME_SHAPE.test(username)) notFound();
  // El perfil depende de datos en vivo: se consulta en cada petición.
  await connection();
  const profile = await fetchQuery(api.profiles.getByUsername, { username });
  if (!profile) notFound();
  if (profile.redirectTo) permanentRedirect(`/${profile.redirectTo}`);
  return <ProfileView username={username} />;
}

export default function ProfilePage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
          Cargando perfil…
        </main>
      }
    >
      <ProfileBody params={params} />
    </Suspense>
  );
}
