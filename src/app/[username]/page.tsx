import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { fetchQuery } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";
import { BACKEND_CONFIGURED } from "@/lib/backend";
import { ProfileView } from "@/components/profiles/profile-view";
import { shareImageUrl, shareSnippet } from "@/lib/share-metadata";

type Props = { params: Promise<{ username: string }> };

const FALLBACK: Metadata = {
  title: "Perfil",
  description: "Perfil de agente en Musas: inmuebles, formación y contacto.",
};

/** Vista previa al compartir el perfil: nombre, sello, bio y foto del agente. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username: raw } = await params;
  const username = decodeURIComponent(raw).toLowerCase();
  if (!BACKEND_CONFIGURED || !USERNAME_SHAPE.test(username)) return FALLBACK;
  await connection();
  const profile = await fetchQuery(api.profiles.getByUsername, {
    username,
  }).catch(() => null);
  if (!profile || profile.redirectTo) return FALLBACK;

  const badge = profile.isMusa
    ? "Musa"
    : profile.realtorVerified
      ? "Agente verificado"
      : "Agente";
  const title = `${profile.name} · ${badge} en Musas`;
  const count = profile.metrics?.published ?? 0;
  const description = shareSnippet(
    profile.bio?.trim() ||
      `${count} ${count === 1 ? "inmueble publicado" : "inmuebles publicados"} en Musas Bienes Raíces.`,
  );
  const image = shareImageUrl(
    profile.avatarUrl ?? profile.listings?.[0]?.images[0],
  );
  const url = `/${profile.username}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "profile",
      locale: "es_VE",
      siteName: "Musas Bienes Raíces",
      images: [{ url: image, alt: profile.name }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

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
