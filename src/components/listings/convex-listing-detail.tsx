"use client";

import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  CalendarDays,
  Check,
  ChevronDown,
  Flag,
  Heart,
  Home,
  Link2,
  MapPin,
  Phone,
  Ruler,
  ShieldCheck,
  Sparkles,
  Trees,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../convex/_generated/api";
import { cityName, type CityId } from "@/data/cities";
import {
  formatListingPrice,
  formatUsd,
  listingOperation,
  type Listing,
} from "@/data/listings";
import { PROPERTY_TYPE_LABELS } from "@/lib/property-types";
import { useAuthFavorites } from "@/hooks/use-auth-favorites";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons/brand-icons";
import { ListingGallery } from "@/components/listings/listing-gallery";
import { ListingTrustBadge } from "@/components/listings/listing-trust-badge";
import { ListingQuestions } from "@/components/listings/listing-questions";
import { ListingSimilar } from "@/components/listings/listing-similar";
import { LevelBadge } from "@/components/profiles/musa-badge";
import { PriceHistory } from "@/components/listings/price-history";
import { ListingsMapLazy } from "@/components/explore/listings-map-lazy";
import { AppChrome } from "@/components/system/app-chrome";
import { clerkAvatarSrc, instagramHref } from "@/lib/clerk-redirect";
import { REPORT_REASONS, type ReportReasonId } from "@/lib/report-reasons";
import { cn } from "@/lib/utils";

type DetailListing = NonNullable<FunctionReturnType<typeof api.listings.getBySlug>>;

const DAY = 24 * 60 * 60 * 1000;

function longDate(ts: number) {
  return new Date(ts).toLocaleDateString("es-VE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function sinceLabel(ts: number) {
  const days = Math.floor((Date.now() - ts) / DAY);
  if (days <= 0) return "hoy";
  if (days === 1) return "hace 1 día";
  if (days < 60) return `hace ${days} días`;
  return `hace ${Math.floor(days / 30)} meses`;
}

function igHandle(raw: string) {
  return raw.startsWith("@") ? raw : `@${raw.replace(/^@/, "")}`;
}

const sectionTitle =
  "font-[family-name:var(--font-bricolage)] text-2xl font-bold tracking-[-0.5px] text-foreground";

const pill =
  "interactive-surface inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-accent";

export function ConvexListingDetail({ slug }: { slug: string }) {
  const listing = useQuery(api.listings.getBySlug, { slug });
  const reportListing = useMutation(api.reports.create);
  const { isFavorite, toggleFavorite } = useAuthFavorites();
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReasonId>("precio_sospechoso");
  const [reportDetails, setReportDetails] = useState("");
  const [fullDescription, setFullDescription] = useState(false);

  if (listing === undefined) {
    return (
      <AppChrome>
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-6 sm:px-8" aria-busy>
          <div className="listing-image-shimmer relative h-[300px] rounded-3xl md:h-[480px]" />
          <div className="mt-8 h-8 w-2/3 rounded-lg bg-muted" />
          <div className="mt-3 h-10 w-1/3 rounded-lg bg-muted" />
        </main>
      </AppChrome>
    );
  }

  if (listing === null) {
    return (
      <AppChrome>
        <main className="mx-auto max-w-3xl px-5 py-24 text-center">
          <p className="font-[family-name:var(--font-bricolage)] text-2xl font-bold text-foreground">
            Este inmueble ya no está publicado
          </p>
          <p className="mt-2 text-muted-foreground">
            Puede que se haya vendido o que su dueño lo haya pausado.
          </p>
          <Link
            href="/buscar"
            className="interactive-surface mt-6 inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
          >
            Ver otros inmuebles
          </Link>
        </main>
      </AppChrome>
    );
  }

  const liked = isFavorite(listing._id);
  const op = listingOperation(listing);
  const isRent = op === "alquiler";
  const city = cityName(listing.cityId as CityId);
  const typeLabel = PROPERTY_TYPE_LABELS[listing.type] ?? "Inmueble";
  const showAgent =
    listing.ownerRealtorVerified === true || listing.ownerIsMusa === true;
  const gallery = listing.images.length > 0 ? listing.images : ["/villa-dusk.png"];
  const contactNumber =
    listing.contactWhatsapp?.trim() || listing.ownerContactPhone?.trim() || "";
  const digits = contactNumber.replace(/\D/g, "");
  const siteBase = (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.musasbienesraices.com"
  ).replace(/\/$/, "");
  const pageUrl =
    typeof window !== "undefined"
      ? window.location.href
      : `${siteBase}/inmuebles/${listing.slug}`;
  const wa = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(
        `Hola, vi "${listing.title}" en Musas y me interesa. ${pageUrl}`,
      )}`
    : null;
  const ig = listing.contactInstagram ? instagramHref(listing.contactInstagram) : null;
  const shareWa = `https://wa.me/?text=${encodeURIComponent(
    `${listing.title} · ${formatListingPrice(listing)} en Musas\n${pageUrl}`,
  )}`;
  const areaForRatio = listing.areaM2 > 0 ? listing.areaM2 : (listing.lotM2 ?? 0);
  const perM2 =
    !isRent && areaForRatio > 0 ? Math.round(listing.priceUsd / areaForRatio) : null;
  const reviewed = listing.trustBadge === "musas_reviewed";
  const description = listing.description.trim();
  const longText = description.length > 420;

  const stats = [
    listing.beds > 0
      ? {
          icon: BedDouble,
          value: String(listing.beds),
          label: listing.beds === 1 ? "Habitación" : "Habitaciones",
        }
      : null,
    listing.baths > 0
      ? {
          icon: Bath,
          value: String(listing.baths),
          label: listing.baths === 1 ? "Baño" : "Baños",
        }
      : null,
    listing.areaM2 > 0
      ? { icon: Ruler, value: `${listing.areaM2} m²`, label: "Construcción" }
      : null,
    listing.lotM2 && listing.lotM2 > 0
      ? { icon: Trees, value: `${listing.lotM2} m²`, label: "Terreno" }
      : null,
  ].filter((s) => s !== null);

  const mapListing: Listing = {
    id: listing._id,
    slug: listing.slug,
    type: listing.type,
    operationType: listing.operationType,
    cityId: listing.cityId as CityId,
    neighborhood: listing.neighborhood,
    title: listing.title,
    priceUsd: listing.priceUsd,
    beds: listing.beds,
    baths: listing.baths,
    areaM2: listing.areaM2,
    image: gallery[0],
    alt: listing.alt ?? listing.title,
    description: "",
    administrationUsd: listing.administrationUsd,
    features: [],
    lat: listing.lat,
    lng: listing.lng,
  };
  const exactLocation =
    typeof listing.lat === "number" && typeof listing.lng === "number";

  const copyLink = () =>
    void navigator.clipboard.writeText(window.location.href).then(
      () => toast.success("Link copiado"),
      () => toast.error("No se pudo copiar"),
    );

  const representation = listing.representation;

  return (
    <AppChrome>
      <main className="flex-1 bg-background pb-32 lg:pb-20">
        <div className="mx-auto w-full max-w-6xl px-5 pt-5 sm:px-8">
          <div className="mb-4 flex items-center justify-between gap-3">
            <Link
              href={`/buscar?ciudad=${encodeURIComponent(listing.cityId)}`}
              className="interactive-surface inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
            >
              <ArrowLeft className="size-4" aria-hidden />
              <span>
                Inmuebles en <span className="text-foreground">{city}</span>
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyLink}
                className="interactive-surface inline-flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-accent sm:w-auto sm:gap-2 sm:px-4"
                aria-label="Copiar link"
              >
                <Link2 className="size-4" aria-hidden />
                <span className="hidden text-sm font-medium sm:inline">Compartir</span>
              </button>
              <button
                type="button"
                onClick={() => void toggleFavorite(listing._id)}
                aria-pressed={liked}
                className="interactive-surface inline-flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-accent sm:w-auto sm:gap-2 sm:px-4"
                aria-label={liked ? "Quitar de guardados" : "Guardar"}
              >
                <Heart
                  className={cn("size-4", liked && "fill-primary text-primary")}
                  aria-hidden
                />
                <span className="hidden text-sm font-medium sm:inline">
                  {liked ? "Guardado" : "Guardar"}
                </span>
              </button>
            </div>
          </div>

          <ListingGallery
            images={gallery}
            alt={listing.alt ?? listing.title}
            overlay={
              listing.status === "published" ? (
                <ListingTrustBadge
                  trustBadge={listing.trustBadge}
                  reviewedAt={listing.reviewedAt}
                />
              ) : null
            }
          />

          <div className="mt-7 grid gap-10 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-14">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="rounded-full bg-primary px-3 py-1 text-primary-foreground">
                  {isRent ? "En alquiler" : "En venta"}
                </span>
                <span className="rounded-full bg-secondary px-3 py-1 text-secondary-foreground">
                  {typeLabel}
                </span>
                {representation === "exclusive_agent" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 px-3 py-1 text-primary">
                    <ShieldCheck className="size-3.5" aria-hidden /> Exclusiva
                  </span>
                ) : null}
                {listing.status !== "published" ? (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">
                    {listing.status === "draft"
                      ? "Borrador: solo tú la ves"
                      : "No publicada: solo tú la ves"}
                  </span>
                ) : null}
              </div>

              <h1 className="mt-4 font-[family-name:var(--font-bricolage)] text-[2rem] leading-[1.08] font-bold tracking-[-0.8px] text-foreground sm:text-[2.5rem] sm:tracking-[-1px]">
                {listing.title}
              </h1>
              <p className="mt-2.5 flex items-start gap-1.5 text-[15px] text-muted-foreground">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                {listing.neighborhood}, {city}
              </p>

              <div className="mt-6">
                <p className="font-[family-name:var(--font-bricolage)] text-[2.25rem] leading-none font-bold tracking-[-1px] text-primary sm:text-[2.75rem]">
                  {formatUsd(listing.priceUsd)}
                  {isRent ? (
                    <span className="ml-1 text-xl font-semibold text-muted-foreground">
                      /mes
                    </span>
                  ) : null}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  {perM2 ? <span>{formatUsd(perM2)} por m²</span> : null}
                  {listing.administrationUsd > 0 ? (
                    <span>Condominio {formatUsd(listing.administrationUsd)}/mes</span>
                  ) : null}
                </div>
                <PriceHistory listingId={listing._id} />
              </div>

              {stats.length > 0 ? (
                <ul
                  className={cn(
                    "mt-7 grid gap-3",
                    stats.length === 3 ? "grid-cols-3" : "grid-cols-2",
                    stats.length >= 4 && "sm:grid-cols-4",
                  )}
                >
                  {stats.map(({ icon: Icon, value, label }) => (
                    <li
                      key={label}
                      className="rounded-2xl border border-border bg-card px-3.5 py-3.5 sm:px-4"
                    >
                      <Icon className="size-5 text-primary" aria-hidden />
                      <p className="mt-2 text-xl font-semibold tracking-tight text-foreground">
                        {value}
                      </p>
                      <p className="text-xs text-muted-foreground">{label}</p>
                    </li>
                  ))}
                </ul>
              ) : null}

              <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <CalendarDays className="size-3.5" aria-hidden />
                Publicado el {longDate(listing.createdAt)} · {sinceLabel(listing.createdAt)}
              </p>

              {/* En móvil el contacto va aquí, antes de la descripción. */}
              <div className="mt-8 lg:hidden">
                <ContactCard
                  listing={listing}
                  showAgent={showAgent}
                  wa={wa}
                  ig={ig}
                  contactNumber={contactNumber}
                />
              </div>

              <section className="mt-12">
                <h2 className={sectionTitle}>Sobre este inmueble</h2>
                <p
                  className={cn(
                    "mt-3 whitespace-pre-line text-[15px] leading-relaxed text-foreground/85",
                    longText && !fullDescription && "line-clamp-6",
                  )}
                >
                  {description}
                </p>
                {longText ? (
                  <button
                    type="button"
                    onClick={() => setFullDescription((v) => !v)}
                    className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                  >
                    {fullDescription ? "Ver menos" : "Leer todo"}
                    <ChevronDown
                      className={cn(
                        "size-4 transition-transform",
                        fullDescription && "rotate-180",
                      )}
                      aria-hidden
                    />
                  </button>
                ) : null}
              </section>

              {listing.features.length > 0 ? (
                <section className="mt-12">
                  <h2 className={sectionTitle}>Lo que tiene</h2>
                  <ul className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                    {listing.features.map((f) => (
                      <li
                        key={f}
                        className="flex items-start gap-2.5 text-[15px] text-foreground"
                      >
                        <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                          <Check className="size-3 stroke-[3]" aria-hidden />
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              <section className="mt-12">
                <h2 className={sectionTitle}>Ficha clara</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Lo que Musas sabe de este aviso, sin letra chica.
                </p>
                <ul className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                  <TrustRow
                    ok={representation != null}
                    title={
                      representation === "exclusive_agent"
                        ? "En exclusiva con un agente"
                        : representation === "owner"
                          ? "Lo publica su propietario"
                          : "Quién lo representa: sin declarar"
                    }
                    body={
                      representation === "exclusive_agent"
                        ? `${listing.ownerName ?? "Su agente"} declaró que tiene la exclusiva. Un inmueble, un aviso: no lo verás repetido.`
                        : representation === "owner"
                          ? "Tratas directo con el dueño, sin intermediarios."
                          : "El anunciante todavía no ha declarado si es el dueño o su agente."
                    }
                  />
                  <TrustRow
                    ok={reviewed}
                    title={reviewed ? "Revisado por Musas" : "Pendiente de revisión"}
                    body={
                      reviewed
                        ? `El equipo de Musas revisó las fotos, el precio y los datos${
                            listing.reviewedAt ? ` el ${longDate(listing.reviewedAt)}` : ""
                          }.`
                        : "El aviso está publicado, pero el equipo de Musas todavía no lo ha revisado."
                    }
                  />
                  <TrustRow
                    ok
                    title="Precio a la vista"
                    body="Si el precio cambia, lo verás junto al precio con la fecha del cambio."
                  />
                </ul>
              </section>

              <section className="mt-12">
                <h2 className={sectionTitle}>Ubicación</h2>
                <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
                  {listing.neighborhood}, {city}
                  {exactLocation ? null : " · ubicación aproximada"}
                </p>
                {/* isolate: los paneles de Leaflet (z-index 400) no tapan el menú fijo */}
                <div className="relative isolate z-0 mt-4">
                  <ListingsMapLazy
                    listings={[mapListing]}
                    compact
                    className="h-[300px] w-full overflow-hidden rounded-2xl border border-border sm:h-[360px]"
                  />
                </div>
              </section>

              <div className="mt-12">
                <ListingQuestions listingId={listing._id} isOwner={listing.isOwner} />
              </div>

              {!listing.isOwner ? (
                <div className="mt-10">
                  <button
                    type="button"
                    onClick={() => setShowReport((v) => !v)}
                    className="interactive-surface inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary"
                  >
                    <Flag className="size-3.5" aria-hidden />
                    ¿Algo no cuadra en este aviso? Avísanos
                  </button>
                  {showReport ? (
                    <form
                      className="mt-3 space-y-3 rounded-2xl border border-border bg-card p-4"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void reportListing({
                          listingId: listing._id,
                          reason: reportReason,
                          details: reportDetails.trim() || undefined,
                        })
                          .then(() => {
                            toast.success("Gracias, el equipo de Musas lo revisará");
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
                          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-foreground"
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
                          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                          placeholder="Ej. las fotos son de otro edificio…"
                        />
                      </label>
                      <button
                        type="submit"
                        className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                      >
                        Enviar aviso
                      </button>
                    </form>
                  ) : null}
                </div>
              ) : null}
            </div>

            <aside className="hidden lg:block">
              <div className="sticky top-24 space-y-4">
                <ContactCard
                  listing={listing}
                  showAgent={showAgent}
                  wa={wa}
                  ig={ig}
                  contactNumber={contactNumber}
                  withPrice
                />
                {!listing.isOwner ? <MusaCard /> : null}
                <div className="rounded-3xl border border-border bg-card p-5">
                  <p className="text-sm font-semibold text-foreground">Compártelo</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <a href={shareWa} target="_blank" rel="noopener noreferrer" className={pill}>
                      <WhatsAppIcon className="size-4" aria-hidden />
                      WhatsApp
                    </a>
                    <button type="button" onClick={copyLink} className={pill}>
                      <Link2 className="size-4" aria-hidden />
                      Copiar link
                    </button>
                  </div>
                </div>
              </div>
            </aside>
          </div>

          <div className="lg:hidden">
            {!listing.isOwner ? (
              <div className="mt-12">
                <MusaCard />
              </div>
            ) : null}
            <a
              href={shareWa}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(pill, "mt-4 w-full")}
            >
              <WhatsAppIcon className="size-4" aria-hidden />
              Compartir por WhatsApp
            </a>
          </div>

          <ListingSimilar
            currentId={listing._id}
            cityId={listing.cityId}
            type={listing.type}
            operationType={op}
          />
        </div>

        {/* Barra fija en móvil y tableta */}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-bold tracking-tight text-foreground">
                {formatListingPrice(listing)}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {listing.neighborhood}
              </p>
            </div>
            {listing.isOwner ? (
              <Link
                href={`/dashboard/inmuebles/${listing._id}`}
                className="interactive-surface inline-flex h-12 shrink-0 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
              >
                Editar ficha
              </Link>
            ) : wa ? (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="interactive-surface inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
              >
                <WhatsAppIcon className="size-4" aria-hidden />
                Escribir
              </a>
            ) : (
              <a
                href="#preguntar"
                className="interactive-surface inline-flex h-12 shrink-0 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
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

function TrustRow({ ok, title, body }: { ok: boolean; title: string; body: string }) {
  return (
    <li className="flex gap-3 px-4 py-4">
      <span
        className={cn(
          "mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full",
          ok
            ? "bg-emerald-600 text-white"
            : "border border-dashed border-muted-foreground/50 text-muted-foreground",
        )}
        aria-hidden
      >
        {ok ? (
          <Check className="size-3.5 stroke-[3]" />
        ) : (
          <span className="size-1.5 rounded-full bg-current" />
        )}
      </span>
      <div>
        <p className="text-[15px] font-semibold text-foreground">{title}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{body}</p>
      </div>
    </li>
  );
}

function MusaCard() {
  return (
    <div className="rounded-3xl bg-[#75152e] p-5 text-[#f3e5c5]">
      <Sparkles className="size-5" aria-hidden />
      <p className="mt-3 font-[family-name:var(--font-bricolage)] text-lg leading-snug font-bold">
        ¿Quieres que una Musa te acompañe?
      </p>
      <p className="mt-1.5 text-sm text-[#f3e5c5]/80">
        Una asesora de Musas va contigo a la visita, revisa los papeles y te dice lo
        que ve.
      </p>
      <Link
        href="/preferencial?paquete=acompanamiento"
        className="interactive-surface mt-4 inline-flex h-10 items-center rounded-full bg-[#f3e5c5] px-4 text-sm font-semibold text-[#340e15] hover:bg-white"
      >
        Conocer el servicio
      </Link>
    </div>
  );
}

function ContactCard({
  listing,
  showAgent,
  wa,
  ig,
  contactNumber,
  withPrice = false,
}: {
  listing: DetailListing;
  showAgent: boolean;
  wa: string | null;
  ig: string | null;
  contactNumber: string;
  withPrice?: boolean;
}) {
  const name = showAgent ? (listing.ownerName ?? "Agente Musas") : "Su propietario";

  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-[0_18px_40px_-28px_rgba(52,14,21,0.45)]">
      {withPrice ? (
        <div className="mb-5 border-b border-border pb-5">
          <p className="text-xs font-medium text-muted-foreground">
            {listingOperation(listing) === "alquiler" ? "Alquiler" : "Precio de venta"}
          </p>
          <p className="mt-1 font-[family-name:var(--font-bricolage)] text-[1.75rem] leading-none font-bold tracking-[-0.6px] text-foreground">
            {formatListingPrice(listing)}
          </p>
        </div>
      ) : null}

      <div className="flex items-center gap-3.5">
        {showAgent && listing.ownerAvatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={clerkAvatarSrc(listing.ownerAvatarUrl, 128)}
            alt=""
            className="size-14 shrink-0 rounded-full border-2 border-primary/20 object-cover object-top"
          />
        ) : (
          <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
            {showAgent ? (
              <span className="text-lg font-semibold">
                {(listing.ownerName ?? "A").slice(0, 1).toUpperCase()}
              </span>
            ) : (
              <Home className="size-6" aria-hidden />
            )}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">
            {showAgent ? "Te atiende" : "Publicado por"}
          </p>
          <p className="text-base leading-snug font-semibold break-words text-foreground">
            {name}
          </p>
          {showAgent && listing.ownerUsername ? (
            <p className="text-sm break-all text-muted-foreground">
              @{listing.ownerUsername}
            </p>
          ) : null}
        </div>
      </div>

      {showAgent ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <LevelBadge isMusa={listing.ownerIsMusa === true} realtorVerified />
          {listing.ownerUsername ? (
            <Link
              href={`/${listing.ownerUsername}`}
              className="text-sm font-semibold text-primary hover:underline"
            >
              Ver perfil
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className="mt-5 space-y-2">
        {listing.isOwner ? (
          <Link
            href={`/dashboard/inmuebles/${listing._id}`}
            className="interactive-surface flex h-12 w-full items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
          >
            Editar ficha
          </Link>
        ) : wa ? (
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="interactive-surface flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground"
          >
            <WhatsAppIcon className="size-4" aria-hidden />
            Escribir por WhatsApp
          </a>
        ) : null}
        {!listing.isOwner && (contactNumber || ig) ? (
          <div className="grid grid-cols-2 gap-2">
            {contactNumber ? (
              <a href={`tel:${contactNumber.replace(/\D/g, "")}`} className={pill}>
                <Phone className="size-4" aria-hidden />
                Llamar
              </a>
            ) : null}
            {ig ? (
              <a
                href={ig}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(pill, !contactNumber && "col-span-2")}
                title={
                  listing.contactInstagram ? igHandle(listing.contactInstagram) : undefined
                }
              >
                <InstagramIcon className="size-4" aria-hidden />
                Instagram
              </a>
            ) : null}
          </div>
        ) : null}
        {!listing.isOwner ? (
          <a href="#preguntar" className={cn(pill, "w-full border-dashed")}>
            Hacer una pregunta
          </a>
        ) : (
          <p className="pt-1 text-center text-xs text-muted-foreground">
            Así ven tu ficha los visitantes.
          </p>
        )}
      </div>
    </div>
  );
}
