"use client";

import { SignInHere } from "@/components/auth/sign-in-here";

import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { useAuth } from "@clerk/nextjs";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  BedDouble,
  Camera,
  Briefcase,
  Flag,
  MapPin,
  Phone,
  Ruler,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../convex/_generated/api";
import { cityName, type CityId } from "@/data/cities";
import { formatListingPrice, listingOperation } from "@/data/listings";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons/brand-icons";
import { ListingImage } from "@/components/listings/listing-image";
import { LevelBadge } from "@/components/profiles/musa-badge";
import { AppChrome } from "@/components/system/app-chrome";
import { useProfilePhoto } from "@/hooks/use-profile-photo";
import { clerkAvatarSrc, instagramHref } from "@/lib/clerk-redirect";
import { cn } from "@/lib/utils";

type OpFilter = "todos" | "venta" | "alquiler";

const PROFILE_REPORT_REASONS = [
  { id: "no_es_agente", label: "No es agente inmobiliario" },
  { id: "suplantacion", label: "Suplanta a otra persona" },
  { id: "estafa", label: "Posible estafa" },
  { id: "otro", label: "Otro" },
] as const;
type ProfileReportReason = (typeof PROFILE_REPORT_REASONS)[number]["id"];

function whatsappHref(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : null;
}

function monthYear(ts: number) {
  return new Date(ts).toLocaleDateString("es-VE", {
    month: "short",
    year: "numeric",
  });
}

export function ProfileView({ username }: { username: string }) {
  const profile = useQuery(api.profiles.getByUsername, { username });
  const report = useMutation(api.profiles.reportProfile);
  const { isSignedIn } = useAuth();
  const [op, setOp] = useState<OpFilter>("todos");
  const [showReport, setShowReport] = useState(false);
  const [reason, setReason] = useState<ProfileReportReason>("no_es_agente");
  const [details, setDetails] = useState("");
  const router = useRouter();
  const redirectTo = profile?.redirectTo ?? null;
  useEffect(() => {
    if (redirectTo) router.replace(`/${redirectTo}`);
  }, [redirectTo, router]);

  if (profile === undefined || (profile !== null && profile.redirectTo !== null)) {
    return (
      <AppChrome>
        <main className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
          Cargando perfil…
        </main>
      </AppChrome>
    );
  }
  if (profile === null) {
    return (
      <AppChrome>
        <main className="mx-auto max-w-3xl px-5 py-20 text-center">
          <p className="text-muted-foreground">Perfil no encontrado.</p>
          <Link href="/" className="mt-4 inline-block text-neon">
            Volver al inicio
          </Link>
        </main>
      </AppChrome>
    );
  }

  if (profile.redirectTo !== null) return null;
  const wa = profile.contactPhone ? whatsappHref(profile.contactPhone) : null;
  const ig = profile.contactInstagram
    ? instagramHref(profile.contactInstagram)
    : null;
  const counts = {
    venta: profile.listings.filter((l) => listingOperation(l) === "venta")
      .length,
    alquiler: profile.listings.filter((l) => listingOperation(l) === "alquiler")
      .length,
  };
  const visible =
    op === "todos"
      ? profile.listings
      : profile.listings.filter((l) => listingOperation(l) === op);

  const share = async () => {
    const url = window.location.href;
    const text = `${profile.name} en Musas`;
    if (navigator.share) {
      try {
        await navigator.share({ title: text, url });
        return;
      } catch {
        // cancelado: caemos a copiar
      }
    }
    await navigator.clipboard.writeText(url).then(
      () => toast.success("Link del perfil copiado"),
      () => toast.error("No se pudo copiar"),
    );
  };

  const metrics = [
    { label: "Exclusivas activas", value: profile.metrics.exclusiveActive },
    { label: "Publicados", value: profile.metrics.published },
    { label: "Vendidos en Musas", value: profile.metrics.soldCount },
    { label: "Alquilados en Musas", value: profile.metrics.rentedCount },
  ];

  const btn =
    "interactive-surface inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm";

  return (
    <AppChrome>
      <main className="flex-1 bg-background pb-20">
        <div className="mx-auto max-w-4xl px-5 pt-8 sm:px-8">
          <header className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="relative shrink-0 self-start">
              {profile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={clerkAvatarSrc(profile.avatarUrl, 480)}
                  alt={`Foto de ${profile.name}`}
                  className={cn(
                    "aspect-[4/5] w-32 shrink-0 rounded-2xl object-cover object-top sm:w-40",
                    profile.isMusa
                      ? "ring-2 ring-[color:var(--realtor-amber)] ring-offset-2 ring-offset-background"
                      : "border border-border",
                  )}
                />
              ) : (
                <span className="inline-flex aspect-[4/5] w-32 shrink-0 items-center justify-center rounded-2xl bg-muted text-4xl font-semibold text-foreground sm:w-40">
                  {profile.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              {profile.isSelf ? <SelfPhotoButton /> : null}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  {profile.name}
                </h1>
                <LevelBadge
                  isMusa={profile.isMusa}
                  realtorVerified={profile.realtorVerified}
                />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                @{profile.username}
              </p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {profile.zone ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-neon/80" aria-hidden />
                    {profile.zone}
                  </span>
                ) : null}
                {profile.yearsExperience != null ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Briefcase className="size-3.5" aria-hidden />
                    {profile.yearsExperience === 1
                      ? "1 año de experiencia"
                      : `${profile.yearsExperience} años de experiencia`}
                  </span>
                ) : null}
              </div>
              {profile.bio ? (
                <p className="mt-3 max-w-2xl text-sm whitespace-pre-line text-foreground/90">
                  {profile.bio}
                </p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2">
                {wa ? (
                  <a
                    href={wa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(btn, "border-neon/40 text-neon hover:bg-neon/10")}
                  >
                    <WhatsAppIcon className="size-4" aria-hidden />
                    WhatsApp
                  </a>
                ) : null}
                {profile.contactPhone ? (
                  <a
                    href={`tel:${profile.contactPhone.replace(/\D/g, "")}`}
                    className={cn(btn, "border-border text-foreground hover:bg-accent")}
                  >
                    <Phone className="size-4" aria-hidden />
                    Llamar
                  </a>
                ) : null}
                {ig ? (
                  <a
                    href={ig}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(btn, "border-border text-foreground hover:bg-accent")}
                  >
                    <InstagramIcon className="size-4" aria-hidden />
                    Instagram
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={() => void share()}
                  className={cn(btn, "border-border text-foreground hover:bg-accent")}
                >
                  <Share2 className="size-4" aria-hidden />
                  Compartir
                </button>
                {profile.isSelf ? (
                  <Link
                    href="/dashboard/cuenta#perfil-publico"
                    className={cn(btn, "border-transparent bg-neon font-semibold text-primary-foreground")}
                  >
                    Editar perfil
                  </Link>
                ) : null}
              </div>
            </div>
          </header>

          <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {metrics.map((m) => (
              <div
                key={m.label}
                className="rounded-xl border border-border bg-muted/30 px-4 py-3"
              >
                <dt className="text-xs text-muted-foreground">{m.label}</dt>
                <dd className="mt-1 text-2xl font-semibold text-foreground">
                  {m.value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">
            Cifras de su actividad en Musas, calculadas por la plataforma.
          </p>

          {profile.courses.length > 0 ? (
            <section className="mt-8">
              <h2 className="text-lg font-semibold text-foreground">Formación</h2>
              <ul className="mt-3 space-y-2">
                {profile.courses.map((c, i) => (
                  <li
                    key={`${c.name}-${i}`}
                    className="flex items-center gap-2 text-sm text-foreground"
                  >
                    <Award className="size-4 text-neon" aria-hidden />
                    {c.name}
                    <span className="text-xs text-muted-foreground">
                      · {monthYear(c.completedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-lg font-semibold text-foreground">
                Inmuebles publicados
              </h2>
              <div className="flex gap-1 rounded-full border border-border p-1 text-sm">
                {(
                  [
                    ["todos", `Todos (${profile.listings.length})`],
                    ["venta", `Venta (${counts.venta})`],
                    ["alquiler", `Alquiler (${counts.alquiler})`],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setOp(id)}
                    aria-pressed={op === id}
                    className={cn(
                      "rounded-full px-3 py-1.5",
                      op === id
                        ? "bg-neon font-semibold text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {visible.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground">
                Sin inmuebles publicados en esta categoría.
              </p>
            ) : (
              <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((l, i) => (
                  <li key={l._id}>
                    <Link
                      href={`/inmuebles/${l.slug}`}
                      className="interactive-surface block overflow-hidden rounded-2xl border border-border bg-card hover:border-neon/40"
                    >
                      <div className="relative aspect-[4/3] w-full bg-muted/40">
                        <ListingImage
                          src={l.images[0] ?? "/villa-dusk.png"}
                          alt={l.alt ?? l.title}
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 300px"
                          preload={i === 0}
                        />
                        <span className="absolute right-2 bottom-2 rounded-full bg-ink/70 px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-white uppercase">
                          {listingOperation(l) === "alquiler" ? "Alquiler" : "Venta"}
                        </span>
                      </div>
                      <div className="space-y-1 p-3">
                        <p className="text-lg font-semibold text-foreground">
                          {formatListingPrice(l)}
                        </p>
                        <p className="truncate text-sm font-medium text-foreground">
                          {l.title}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {l.neighborhood}, {cityName(l.cityId as CityId)}
                        </p>
                        <p className="flex gap-3 text-xs text-muted-foreground">
                          {l.beds > 0 ? (
                            <span className="inline-flex items-center gap-1">
                              <BedDouble className="size-3" aria-hidden />
                              {l.beds}
                            </span>
                          ) : null}
                          {l.areaM2 > 0 ? (
                            <span className="inline-flex items-center gap-1">
                              <Ruler className="size-3" aria-hidden />
                              {l.areaM2} m²
                            </span>
                          ) : null}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {!profile.isSelf ? (
            <div className="mt-10">
              <button
                type="button"
                onClick={() => setShowReport((v) => !v)}
                className="interactive-surface inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-amber-600 dark:hover:text-amber-200/90"
              >
                <Flag className="size-3.5" aria-hidden />
                Reportar perfil
              </button>
              {showReport ? (
                isSignedIn ? (
                  <form
                    className="mt-3 max-w-md space-y-3 rounded-xl border border-border bg-muted/30 p-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void report({
                        profileUserId: profile._id,
                        reason,
                        details: details.trim() || undefined,
                      })
                        .then(() => {
                          toast.success("Reporte enviado al equipo Musas");
                          setShowReport(false);
                          setDetails("");
                        })
                        .catch((err) =>
                          toast.error(
                            err instanceof Error ? err.message : "No se pudo enviar",
                          ),
                        );
                    }}
                  >
                    <label className="block space-y-1 text-sm">
                      <span className="text-muted-foreground">Motivo</span>
                      <select
                        value={reason}
                        onChange={(e) =>
                          setReason(e.target.value as ProfileReportReason)
                        }
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground"
                      >
                        {PROFILE_REPORT_REASONS.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1 text-sm">
                      <span className="text-muted-foreground">Detalle (opcional)</span>
                      <textarea
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                        rows={2}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                      />
                    </label>
                    <button
                      type="submit"
                      className="rounded-full bg-neon px-4 py-2 text-sm font-semibold text-primary-foreground"
                    >
                      Enviar reporte
                    </button>
                  </form>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">
                    <SignInHere>
                      <button type="button" className="text-neon underline">
                        Inicia sesión
                      </button>
                    </SignInHere>{" "}
                    para reportar este perfil.
                  </p>
                )
              ) : null}
            </div>
          ) : null}
        </div>
      </main>
    </AppChrome>
  );
}

/** En tu propio perfil: botón de cámara sobre la foto para cambiarla aquí mismo. */
function SelfPhotoButton() {
  const { upload, working } = useProfilePhoto();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        disabled={working}
        onClick={() => input.current?.click()}
        aria-label="Cambiar foto de perfil"
        title="Cambiar foto"
        className="absolute -right-1 -bottom-1 inline-flex size-9 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-sm hover:bg-muted disabled:opacity-60"
      >
        {working ? (
          <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : (
          <Camera className="size-4" aria-hidden />
        )}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        className="hidden"
        onChange={(e) => {
          void upload(e.target.files?.[0]).then(() => {
            if (input.current) input.current.value = "";
          });
        }}
      />
    </>
  );
}
