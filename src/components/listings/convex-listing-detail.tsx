"use client";

import Link from "next/link";
import { useAuth, SignInButton } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Check,
  Flag,
  Heart,
  Link2,
  MapPin,
  Phone,
  Ruler,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { cityName, type CityId } from "@/data/cities";
import {
  formatListingPrice,
  formatUsd,
  listingOperation,
} from "@/data/listings";
import { useAuthFavorites } from "@/hooks/use-auth-favorites";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons/brand-icons";
import { ListingImage } from "@/components/listings/listing-image";
import { ListingTrustBadge } from "@/components/listings/listing-trust-badge";
import { LevelBadge } from "@/components/profiles/musa-badge";
import { PriceHistory } from "@/components/listings/price-history";
import { AppChrome } from "@/components/system/app-chrome";
import { clerkAvatarSrc, instagramHref } from "@/lib/clerk-redirect";
import {
  REPORT_REASONS,
  type ReportReasonId,
} from "@/lib/report-reasons";

function whatsappHref(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : null;
}

function displayPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.length >= 10) return raw.trim();
  return raw.trim();
}

export function ConvexListingDetail({ slug }: { slug: string }) {
  const listing = useQuery(api.listings.getBySlug, { slug });
  const threads = useQuery(
    api.questions.listForListing,
    listing ? { listingId: listing._id } : "skip",
  );
  const ask = useMutation(api.questions.ask);
  const answer = useMutation(api.questions.answer);
  const reportListing = useMutation(api.reports.create);
  const { isSignedIn } = useAuth();
  const { isFavorite, toggleFavorite } = useAuthFavorites();
  const [question, setQuestion] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] =
    useState<ReportReasonId>("precio_sospechoso");
  const [reportDetails, setReportDetails] = useState("");

  if (listing === undefined) {
    return (
      <AppChrome>
        <main className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
          Cargando ficha…
        </main>
      </AppChrome>
    );
  }

  if (listing === null) {
    return (
      <AppChrome>
        <main className="mx-auto max-w-3xl px-5 py-20 text-center">
          <p className="text-muted-foreground">Inmueble no encontrado.</p>
          <Link href="/" className="mt-4 inline-block text-neon">
            Volver al inicio
          </Link>
        </main>
      </AppChrome>
    );
  }

  const liked = isFavorite(listing._id);
  const showAgent =
    listing.ownerRealtorVerified === true || listing.ownerIsMusa === true;
  const gallery =
    listing.images.length > 0 ? listing.images : ["/villa-dusk.png"];
  const safeIndex = Math.min(activeImage, gallery.length - 1);
  const image = gallery[safeIndex] ?? gallery[0];
  const nextImage =
    gallery.length > 1 ? gallery[(safeIndex + 1) % gallery.length] : null;
  const contactNumber =
    listing.contactWhatsapp?.trim() ||
    listing.ownerContactPhone?.trim() ||
    "";
  const wa = contactNumber ? whatsappHref(contactNumber) : null;
  const ig = listing.contactInstagram
    ? instagramHref(listing.contactInstagram)
    : null;
  const siteBase = (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.musasbienesraices.com"
  ).replace(/\/$/, "");
  const pageUrl =
    typeof window !== "undefined"
      ? window.location.href
      : `${siteBase}/inmuebles/${listing.slug}`;
  const op = listingOperation(listing);
  const shareWa = `https://wa.me/?text=${encodeURIComponent(
    `${listing.title} — ${formatListingPrice(listing)} en Musas (${op})\n${pageUrl}`,
  )}`;
  return (
    <AppChrome>
    <main className="flex-1 bg-background pb-32 sm:pb-20">
      <div className="mx-auto max-w-3xl px-5 pt-8 sm:px-8">
        <Link
          href="/#inmuebles"
          className="interactive-surface inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-neon"
        >
          <ArrowLeft className="size-4" /> Volver
        </Link>

        <div className="relative mt-6 overflow-hidden rounded-2xl border border-border bg-muted/30">
          <div className="relative aspect-[4/3] max-h-[70vh] w-full">
            <ListingImage
              src={image}
              alt={listing.alt ?? listing.title}
              sizes="(max-width: 768px) 100vw, 768px"
              fit="contain"
              preload={safeIndex === 0}
            />
            {nextImage ? (
              // Warm the next photo so the gallery switches without a blank wait.
              <div className="pointer-events-none invisible absolute inset-0" aria-hidden>
                <ListingImage
                  src={nextImage}
                  alt=""
                  sizes="(max-width: 768px) 100vw, 768px"
                  fit="contain"
                />
              </div>
            ) : null}
          </div>
          {listing.status === "published" ? (
            <ListingTrustBadge
              trustBadge={listing.trustBadge}
              reviewedAt={listing.reviewedAt}
              className="absolute left-3 top-3"
            />
          ) : null}
        </div>

        {gallery.length > 1 ? (
          <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {gallery.map((src, i) => (
              <li key={`${src}-${i}`}>
                <button
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`relative flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40 ${
                    i === safeIndex
                      ? "border-neon"
                      : "border-border opacity-80 hover:opacity-100"
                  }`}
                  aria-label={`Foto ${i + 1}`}
                >
                  <ListingImage src={src} alt="" sizes="64px" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <p className="mt-6 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-3.5 text-neon/80" />
          {listing.neighborhood}, {cityName(listing.cityId as CityId)}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
          {listing.title}
        </h1>
        <p className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-sm text-muted-foreground">
            {op === "alquiler" ? "Alquiler" : "Venta"}
            {listing.badge ? ` · ${listing.badge}` : ""} ·
          </span>
          <span className="text-3xl font-semibold tracking-tight text-foreground">
            {formatListingPrice(listing)}
          </span>
        </p>
        <PriceHistory listingId={listing._id} />
        {showAgent ? (
          <div
            className="mt-5 rounded-2xl border-2 border-emerald-500/70 bg-emerald-500/5 px-4 py-3.5 shadow-[0_0_0_1px_rgba(16,185,129,0.12)]"
            title="Agente con Plan Agente aprobado por Musas. No certifica la propiedad."
          >
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <LevelBadge
                isMusa={listing.ownerIsMusa === true}
                realtorVerified
              />
            </div>
            <div className="flex items-center gap-3">
              {listing.ownerAvatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={clerkAvatarSrc(listing.ownerAvatarUrl, 96)}
                  alt=""
                  className="size-12 shrink-0 rounded-full border border-emerald-500/40 object-cover"
                />
              ) : (
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/10 text-base font-semibold text-emerald-700 dark:text-emerald-300">
                  {(listing.ownerName ?? "A").slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-medium text-foreground">
                  {listing.ownerName ?? "Agente Musas"}
                </p>
                {listing.ownerUsername ? (
                  <p className="truncate text-sm text-muted-foreground">
                    @{listing.ownerUsername}
                  </p>
                ) : null}
              </div>
              {listing.ownerUsername ? (
                <Link
                  href={`/${listing.ownerUsername}`}
                  className="shrink-0 text-sm font-medium text-neon hover:underline"
                >
                  Ver perfil
                </Link>
              ) : null}
            </div>
            {wa || ig ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {wa ? (
                  <a
                    href={wa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-surface inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-emerald-500/50 bg-emerald-500/10 px-4 text-sm font-medium text-emerald-700 hover:bg-emerald-500/15 sm:flex-none dark:text-emerald-300"
                  >
                    <WhatsAppIcon className="size-4" aria-hidden />
                    WhatsApp
                  </a>
                ) : null}
                {ig ? (
                  <a
                    href={ig}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-surface inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-emerald-500/50 bg-emerald-500/10 px-4 text-sm font-medium text-emerald-700 hover:bg-emerald-500/15 sm:flex-none dark:text-emerald-300"
                  >
                    <InstagramIcon className="size-4" aria-hidden />
                    Instagram
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
        {listing.representation === "exclusive_agent" ? (
          <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-foreground">
            <ShieldCheck className="size-4 text-neon" aria-hidden />
            <span className="font-medium">Exclusiva</span>
            <span className="text-muted-foreground">·</span>
            {listing.ownerUsername ? (
              <Link
                href={`/${listing.ownerUsername}`}
                className="text-muted-foreground hover:text-neon"
              >
                Representado por @{listing.ownerUsername}
              </Link>
            ) : (
              <span className="text-muted-foreground">
                Representado por {listing.ownerName ?? "su agente"}
              </span>
            )}
          </p>
        ) : listing.representation === "owner" ? (
          <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Check className="size-4 text-neon" aria-hidden />
            Publicado por su propietario
          </p>
        ) : null}
        <p className="mt-4 text-muted-foreground">{listing.description}</p>

        <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
          {listing.beds > 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <BedDouble className="size-3.5" /> {listing.beds}{" "}
              {listing.beds === 1 ? "habitación" : "habitaciones"}
            </span>
          ) : null}
          {listing.baths > 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <Bath className="size-3.5" /> {listing.baths}{" "}
              {listing.baths === 1 ? "baño" : "baños"}
            </span>
          ) : null}
          {listing.areaM2 > 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <Ruler className="size-3.5" /> {listing.areaM2} m² construcción
            </span>
          ) : null}
          {listing.lotM2 && listing.lotM2 > 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <Ruler className="size-3.5" /> {listing.lotM2} m² terreno
            </span>
          ) : null}
        </div>

        <div className="mt-6 flex items-center justify-between rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm">
          <span className="text-muted-foreground">Condominio mensual</span>
          <strong className="text-foreground">
            {formatUsd(listing.administrationUsd)}
          </strong>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {listing.features.map((f) => (
            <span
              key={f}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs text-foreground"
            >
              <Check className="size-3 text-neon" />
              {f}
            </span>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void toggleFavorite(listing._id)}
            className="interactive-surface inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm text-foreground hover:bg-accent"
          >
            <Heart className={`size-4 ${liked ? "fill-neon text-neon" : ""}`} />
            {liked ? "Guardado" : "Guardar inmueble"}
          </button>
          <button
            type="button"
            onClick={() => {
              const url = window.location.href;
              void navigator.clipboard.writeText(url).then(
                () => toast.success("Link copiado — pásalo al grupo"),
                () => toast.error("No se pudo copiar"),
              );
            }}
            className="interactive-surface inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm text-foreground hover:bg-accent"
          >
            <Link2 className="size-4" aria-hidden />
            Copiar link
          </button>
          <a
            href={shareWa}
            target="_blank"
            rel="noopener noreferrer"
            className="interactive-surface inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm text-foreground hover:bg-accent"
            title="Comparte este inmueble por WhatsApp"
          >
            <Share2 className="size-4" aria-hidden />
            Compartir por WhatsApp
          </a>
          {!showAgent && wa ? (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="interactive-surface inline-flex h-11 items-center gap-2 rounded-full border border-neon/40 px-5 text-sm text-neon hover:bg-neon/10"
            >
              <WhatsAppIcon className="size-4" aria-hidden />
              WhatsApp
              {contactNumber ? (
                <span className="font-normal text-neon/80">
                  · {displayPhone(contactNumber)}
                </span>
              ) : null}
            </a>
          ) : null}
          {!showAgent && contactNumber ? (
            <a
              href={`tel:${contactNumber.replace(/\D/g, "")}`}
              className="interactive-surface inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm text-foreground hover:bg-accent"
            >
              <Phone className="size-4" aria-hidden />
              Llamar
            </a>
          ) : null}
          {!showAgent && ig ? (
            <a
              href={ig}
              target="_blank"
              rel="noopener noreferrer"
              className="interactive-surface inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm text-foreground hover:bg-accent"
            >
              <InstagramIcon className="size-4" aria-hidden />
              Instagram
              {listing.contactInstagram ? (
                <span className="font-normal text-muted-foreground">
                  {listing.contactInstagram.startsWith("@")
                    ? listing.contactInstagram
                    : `@${listing.contactInstagram.replace(/^@/, "")}`}
                </span>
              ) : null}
            </a>
          ) : null}
          {listing.isOwner ? (
            <Link
              href={`/dashboard/inmuebles/${listing._id}`}
              className="interactive-surface inline-flex h-11 items-center rounded-full bg-neon px-5 text-sm font-semibold text-primary-foreground"
            >
              Editar ficha
            </Link>
          ) : null}
        </div>

        {!listing.isOwner ? (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowReport((v) => !v)}
              className="interactive-surface inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-amber-600 dark:hover:text-amber-200/90"
            >
              <Flag className="size-3.5" aria-hidden />
              ¿Precio o fotos no cuadran? Avísanos
            </button>
            {showReport ? (
              <form
                className="mt-3 space-y-3 rounded-xl border border-border bg-muted/30 p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  void reportListing({
                    listingId: listing._id,
                    reason: reportReason,
                    details: reportDetails.trim() || undefined,
                  })
                    .then(() => {
                      toast.success("Reporte enviado a ops Musas");
                      setShowReport(false);
                      setReportDetails("");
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
                    value={reportReason}
                    onChange={(e) =>
                      setReportReason(e.target.value as ReportReasonId)
                    }
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground"
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1 text-sm">
                  <span className="text-muted-foreground">Detalle (opcional)</span>
                  <textarea
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    rows={2}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                    placeholder="Ej. las fotos son de otro edificio…"
                  />
                </label>
                <button
                  type="submit"
                  className="rounded-full bg-neon px-4 py-2 text-sm font-semibold text-primary-foreground"
                >
                  Enviar reporte
                </button>
              </form>
            ) : null}
          </div>
        ) : null}

        <section
          className="mt-14 border-t border-border pt-10"
          id="preguntar"
        >
          <h2 className="text-xl font-semibold text-foreground">
            Preguntar al vendedor
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Preguntas públicas en la ficha — queda el historial, sin chats
            sueltos.
          </p>

          {!isSignedIn ? (
            <div className="mt-6 rounded-xl border border-border p-4 text-sm text-muted-foreground">
              <SignInButton mode="modal">
                <button type="button" className="text-neon underline">
                  Inicia sesión
                </button>
              </SignInButton>{" "}
              para preguntar sobre este inmueble.
            </div>
          ) : (
            <form
              className="mt-6 space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  await ask({ listingId: listing._id, body: question });
                  setQuestion("");
                  toast.success("Pregunta enviada");
                } catch (err) {
                  toast.error(
                    err instanceof Error ? err.message : "No se pudo enviar",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              <label className="block space-y-2">
                <span className="text-sm text-muted-foreground">Tu pregunta</span>
                <textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  rows={3}
                  placeholder="¿Está disponible la visita este fin de semana? (mín. 10 caracteres)"
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-neon/50"
                />
              </label>
              <button
                type="submit"
                disabled={busy || question.trim().length < 10}
                className="interactive-surface inline-flex h-10 items-center rounded-full bg-neon px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                Preguntar
              </button>
            </form>
          )}

          <ul className="mt-8 space-y-6">
            {(threads ?? []).map((t) => (
              <li
                key={t._id}
                className="rounded-xl border border-border bg-muted/30 p-4"
              >
                <p className="text-xs text-muted-foreground">{t.askerName}</p>
                <p className="mt-1 text-foreground">{t.body}</p>
                {t.answer ? (
                  <div className="mt-3 border-l-2 border-neon/40 pl-3">
                    <p className="text-xs text-neon">Respuesta del vendedor</p>
                    <p className="mt-1 text-sm text-foreground">{t.answer.body}</p>
                  </div>
                ) : listing.isOwner ? (
                  <form
                    className="mt-3 space-y-2"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const body = replyDrafts[t._id] ?? "";
                      try {
                        await answer({
                          questionId: t._id as Id<"questions">,
                          body,
                        });
                        toast.success("Respuesta publicada");
                        setReplyDrafts((d) => ({ ...d, [t._id]: "" }));
                      } catch (err) {
                        toast.error(
                          err instanceof Error
                            ? err.message
                            : "No se pudo responder",
                        );
                      }
                    }}
                  >
                    <textarea
                      value={replyDrafts[t._id] ?? ""}
                      onChange={(e) =>
                        setReplyDrafts((d) => ({
                          ...d,
                          [t._id]: e.target.value,
                        }))
                      }
                      rows={2}
                      placeholder="Escribe tu respuesta…"
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                    />
                    <button
                      type="submit"
                      className="text-sm font-medium text-neon hover:underline"
                    >
                      Responder
                    </button>
                  </form>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Esperando respuesta del vendedor
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 truncate text-lg font-semibold text-foreground">
            {formatListingPrice(listing)}
          </p>
          {wa ? (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="interactive-surface inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-neon px-5 text-sm font-semibold text-primary-foreground"
            >
              <WhatsAppIcon className="size-4" aria-hidden />
              WhatsApp
            </a>
          ) : (
            <a
              href="#preguntar"
              className="interactive-surface inline-flex h-11 shrink-0 items-center rounded-full bg-neon px-5 text-sm font-semibold text-primary-foreground"
            >
              Preguntar
            </a>
          )}
        </div>
      </div>
    </main>
    </AppChrome>
  );
}
