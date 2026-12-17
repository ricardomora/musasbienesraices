"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { api } from "../../../convex/_generated/api";
import { PublicProfileCard } from "@/components/dashboard/public-profile-card";
import { PublicProfileSettings } from "@/components/profiles/public-profile-settings";

/** Mi panel → Mi perfil público: enlace para compartir y datos de la página. */
export function UserPublicProfile() {
  const profile = useQuery(api.profiles.myPublicProfile);

  return (
    <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8 lg:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">
        Mi perfil público
      </h1>
      {profile === undefined ? (
        <p className="mt-6 text-sm text-muted-foreground">Cargando…</p>
      ) : !profile?.eligible ? (
        <div className="mt-6 rounded-2xl border border-border bg-card p-5 text-sm">
          <p className="text-foreground">
            La página pública (musas…/tu-usuario) es para agentes con Plan Agente
            activo y para las Musas.
          </p>
          <p className="mt-2 text-muted-foreground">
            Con ella compartes todos tus inmuebles en un solo enlace y apareces en
            «Conoce a las Musas».
          </p>
          <Link
            href="/dashboard/cuenta#plan-agente"
            className="mt-4 inline-flex min-h-10 items-center rounded-full bg-primary px-4 font-semibold text-primary-foreground hover:opacity-90"
          >
            Ver Plan Agente
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          <PublicProfileCard />
          <PublicProfileSettings />
        </div>
      )}
    </div>
  );
}
