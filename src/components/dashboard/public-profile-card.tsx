"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useQuery } from "convex/react";
import { Check, Copy, ExternalLink, Pencil } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { clerkAvatarSrc } from "@/lib/clerk-redirect";

const noop = () => () => {};

/**
 * Mis inmuebles → tarjeta con el enlace público del asesor (/<usuario>),
 * para copiarlo y compartirlo fácil. Solo para cuentas con página pública.
 */
export function PublicProfileCard() {
  const profile = useQuery(api.profiles.myPublicProfile);
  const me = useQuery(api.users.me);
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const [copied, setCopied] = useState(false);

  if (!profile?.eligible || !profile.username || !me) return null;

  const url = `${origin}/${profile.username}`;
  const avatar = me.photoUrl || me.avatarUrl;
  const shown = url.replace(/^https?:\/\/(www\.)?/, "");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-label="Tu perfil público"
      className="mt-6 flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:p-5"
    >
      <div className="flex min-w-0 flex-1 items-center gap-4">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={clerkAvatarSrc(avatar, 128)}
            alt=""
            className="size-14 shrink-0 rounded-full object-cover object-top"
          />
        ) : (
          <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-muted text-xl font-semibold text-foreground">
            {(me.name ?? profile.username).slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate font-semibold text-foreground">
            {me.name ?? profile.username}
            {profile.isMusa ? <span className="ml-1.5 text-sm text-neon">Musa ✦</span> : null}
          </p>
          <p className="text-sm text-muted-foreground">@{profile.username}</p>
          <p className="mt-1 truncate text-sm text-foreground" title={url}>
            Tu página: <span className="font-medium">{shown}</span>
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copy}
          className="interactive-surface inline-flex h-10 items-center gap-2 rounded-full bg-neon px-4 text-sm font-semibold text-primary-foreground"
          aria-live="polite"
        >
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? "Enlace copiado" : "Copiar enlace"}
        </button>
        <Link
          href={`/${profile.username}`}
          className="interactive-surface inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground hover:bg-accent"
        >
          <ExternalLink className="size-4" aria-hidden />
          Ver mi perfil
        </Link>
        <Link
          href="/dashboard/cuenta#perfil-publico"
          className="interactive-surface inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground hover:bg-accent"
        >
          <Pencil className="size-4" aria-hidden />
          Editar perfil
        </Link>
      </div>
    </section>
  );
}
