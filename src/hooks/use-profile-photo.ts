"use client";

import { useAuth } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "../../convex/_generated/api";
import { squareAvatarImage } from "@/lib/compress-image";
import { uploadThingFileUrl, useUploadThing } from "@/lib/uploadthing";

/** Subir / quitar la foto de perfil propia (UploadThing + Convex). */
export function useProfilePhoto() {
  const setPhoto = useMutation(api.users.setProfilePhoto);
  const removePhoto = useMutation(api.users.removeProfilePhoto);
  const { getToken } = useAuth();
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

  async function upload(file: File | undefined) {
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
    }
  }

  async function remove() {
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

  return { upload, remove, working: busy || isUploading };
}
