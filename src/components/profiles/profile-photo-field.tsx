"use client";

import { useAuth } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { Camera } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "../../../convex/_generated/api";
import { squareAvatarImage } from "@/lib/compress-image";
import { clerkAvatarSrc } from "@/lib/clerk-redirect";
import { uploadThingFileUrl, useUploadThing } from "@/lib/uploadthing";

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
  const setPhoto = useMutation(api.users.setProfilePhoto);
  const removePhoto = useMutation(api.users.removeProfilePhoto);
  const { getToken } = useAuth();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const { startUpload, isUploading } = useUploadThing("profilePhotoUploader", {
    onUploadError: (e) => {
      toast.error(
        /unauthori[sz]ed/i.test(e.message)
          ? "Tu sesión expiró, vuelve a intentar"
          : e.message,
      );
    },
  });

  if (!me) return null;
  const shown = me.photoUrl || me.avatarUrl;
  const working = busy || isUploading;

  async function onPick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      // Clerk no renueva la sesión en un POST: renovamos antes de subir.
      await getToken({ skipCache: true }).catch(() => null);
      const square = await squareAvatarImage(file);
      const res = await startUpload([square]);
      const first = res?.[0];
      const url = first ? uploadThingFileUrl(first) : null;
      if (!url) {
        toast.error("No se pudo subir la foto. Intenta de nuevo.");
        return;
      }
      await setPhoto({ url, key: first?.key });
      toast.success("Foto actualizada");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo subir la foto");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function onRemove() {
    setBusy(true);
    try {
      await removePhoto({});
      toast.success("Foto quitada");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo quitar la foto");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 flex items-center gap-4">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-border">
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={clerkAvatarSrc(shown, 160)}
            alt="Tu foto de perfil"
            className="size-full object-cover"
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
            : "Ahora usamos la foto de tu cuenta de acceso. Sube una de frente, con buena luz; la recortamos en cuadrado."}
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
