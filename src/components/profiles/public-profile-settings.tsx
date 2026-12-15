"use client";

import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "../../../convex/_generated/api";
import { ProfilePhotoField } from "./profile-photo-field";

type Initial = {
  username: string;
  bio: string;
  zone: string;
  yearsExperience: number | null;
};

/** Cuenta → Perfil público (/<usuario>): solo agentes verificados, Musas y admins. */
export function PublicProfileSettings() {
  const data = useQuery(api.profiles.myPublicProfile);
  const claim = useMutation(api.profiles.claimUsername);

  if (!data || !data.eligible) return null;

  return (
    <section
      id="perfil-publico"
      className="scroll-mt-24 rounded-2xl border border-border p-5"
    >
      <h2 className="text-lg font-semibold text-foreground">Perfil público</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Tu página en Musas con tus inmuebles, formación y contacto.
      </p>
      <ProfilePhotoField />
      {data.username ? (
        <ProfileForm
          key={data.username}
          initial={{
            username: data.username,
            bio: data.bio,
            zone: data.zone,
            yearsExperience: data.yearsExperience,
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() =>
            void claim({})
              .then(() => toast.success("Tu perfil público está listo"))
              .catch((e) =>
                toast.error(e instanceof Error ? e.message : "Error"),
              )
          }
          className="interactive-surface mt-4 inline-flex h-10 items-center rounded-full bg-neon px-5 text-sm font-semibold text-primary-foreground"
        >
          Crear mi perfil público
        </button>
      )}
    </section>
  );
}

function ProfileForm({ initial }: { initial: Initial }) {
  const update = useMutation(api.profiles.updateMyProfile);
  const [username, setUsername] = useState(initial.username);
  const [bio, setBio] = useState(initial.bio);
  const [zone, setZone] = useState(initial.zone);
  const [years, setYears] = useState(
    initial.yearsExperience == null ? "" : String(initial.yearsExperience),
  );
  const [busy, setBusy] = useState(false);
  // Comprobación en vivo, 400 ms después de dejar de escribir.
  const [checked, setChecked] = useState(initial.username);
  useEffect(() => {
    const t = setTimeout(() => setChecked(username), 400);
    return () => clearTimeout(t);
  }, [username]);
  const changed = checked !== initial.username;
  const availability = useQuery(
    api.profiles.checkUsername,
    changed && checked ? { username: checked } : "skip",
  );
  const pending = username !== checked || (changed && availability === undefined);
  const blocked = username !== initial.username && (pending || availability?.ok === false);

  const field =
    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-neon/50";

  async function save() {
    setBusy(true);
    try {
      await update({
        username,
        bio,
        zone,
        yearsExperience: years === "" ? null : Number(years),
      });
      toast.success("Perfil público guardado");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo guardar");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="mt-4 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <label className="block space-y-1">
        <span className="text-sm text-muted-foreground">Usuario</span>
        <div className="flex items-center rounded-lg border border-border bg-background focus-within:border-neon/50">
          <span className="pl-3 text-sm text-muted-foreground">
            musasbienesraices.com/
          </span>
          <input
            value={username}
            onChange={(e) =>
              setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ""))
            }
            maxLength={30}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent py-2 pr-3 text-sm text-foreground outline-none"
          />
        </div>
        {username !== initial.username ? (
          <span
            aria-live="polite"
            className={`block text-xs ${
              pending
                ? "text-muted-foreground"
                : availability?.ok
                  ? "text-emerald-400"
                  : "text-red-400"
            }`}
          >
            {pending ? "Comprobando…" : availability?.reason}
          </span>
        ) : null}
        <span className="text-xs text-muted-foreground">
          Como en Instagram: 3 a 30 caracteres, letras minúsculas, números, punto
          y guion bajo. Si no lo cambias, usamos tu Instagram (si está libre) o
          tu nombre.{" "}
          <Link href={`/${initial.username}`} className="text-neon hover:underline">
            Ver mi perfil
          </Link>
        </span>
      </label>
      <label className="block space-y-1">
        <span className="text-sm text-muted-foreground">Zona donde trabajas</span>
        <input
          value={zone}
          onChange={(e) => setZone(e.target.value)}
          maxLength={80}
          placeholder="Ej. Chacao, Las Mercedes y El Hatillo"
          className={field}
        />
      </label>
      <label className="block space-y-1">
        <span className="text-sm text-muted-foreground">Años de experiencia</span>
        <input
          value={years}
          onChange={(e) => setYears(e.target.value.replace(/\D/g, "").slice(0, 2))}
          inputMode="numeric"
          placeholder="Ej. 5"
          className={`${field} max-w-32`}
        />
      </label>
      <label className="block space-y-1">
        <span className="text-sm text-muted-foreground">Bio</span>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={600}
          rows={4}
          placeholder="Cuéntale a los compradores cómo trabajas."
          className={field}
        />
      </label>
      <button
        type="submit"
        disabled={busy || blocked}
        className="interactive-surface inline-flex h-10 items-center rounded-full bg-neon px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
      >
        Guardar perfil público
      </button>
    </form>
  );
}
