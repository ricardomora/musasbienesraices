"use client";

import { useQuery } from "convex/react";
import { Camera } from "lucide-react";
import { useRef } from "react";
import { api } from "../../../convex/_generated/api";
import { useProfilePhoto } from "@/hooks/use-profile-photo";
import { clerkAvatarSrc } from "@/lib/clerk-redirect";

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "M"
  );
}

/** Cuenta → Perfil público: la foto que ven compradores en tu perfil, fichas y en el home. */
export function ProfilePhotoField() {
  const me = useQuery(api.users.me);
  const { upload, remove, working } = useProfilePhoto();
  const input = useRef<HTMLInputElement>(null);

  if (!me) return null;
  const shown = me.photoUrl || me.avatarUrl;

  async function onPick(file: File | undefined) {
    await upload(file);
    if (input.current) input.current.value = "";
  }

  async function onRemove() {
    await remove();
  }

  return (
    <div className="mt-4 flex items-center gap-4">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-border">
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={clerkAvatarSrc(shown, 160)}
            alt="Tu foto de perfil"
            className="size-full object-cover object-top"
          />
        ) : (
          <span className="flex size-full items-center justify-center text-xl font-semibold text-foreground">
            {initials(me.name ?? me.email)}
          </span>
        )}
        {working ? (
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-xs font-medium text-white">
            Subiendo…
          </span>
        ) : null}
      </div>
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={working}
            onClick={() => input.current?.click()}
            className="interactive-surface inline-flex h-9 items-center gap-2 rounded-full bg-neon px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            <Camera className="size-4" aria-hidden />
            {me.photoUrl ? "Cambiar foto" : "Subir foto"}
          </button>
          {me.photoUrl ? (
            <button
              type="button"
              disabled={working}
              onClick={() => void onRemove()}
              className="inline-flex h-9 items-center rounded-full border border-border px-4 text-sm text-foreground hover:bg-muted/40 disabled:opacity-50"
            >
              Quitar foto
            </button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          {me.photoUrl
            ? "Es la foto que ven en tu perfil, tus fichas y en Conoce a las Musas."
            : "Ahora usamos la foto de tu cuenta de acceso. Sube una de frente, con buena luz. Se guarda completa."}
        </p>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        className="hidden"
        onChange={(e) => void onPick(e.target.files?.[0])}
      />
    </div>
  );
}
