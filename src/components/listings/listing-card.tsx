"use client";

import Link from "next/link";
import { useState, type MouseEvent } from "react";
import {
  Bath,
  BedDouble,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  Ruler,
} from "lucide-react";
import { listingLocation, listingOperation, type Listing } from "@/data/listings";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons/brand-icons";
import { ListingImage } from "@/components/listings/listing-image";
import { ListingTrustBadge } from "@/components/listings/listing-trust-badge";
import { clerkAvatarSrc, instagramHref } from "@/lib/clerk-redirect";
import { formatUsd } from "@/lib/money";
import { cn } from "@/lib/utils";

function whatsappHref(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : null;
}

function formatCardPrice(listing: Listing) {
  const suffix =
    listingOperation(listing) === "alquiler" ? "/mes" : "";
  return { amount: formatUsd(listing.priceUsd), suffix };
}

function listingGallery(listing: Listing): string[] {
  const fromImages = (listing.images ?? []).filter(Boolean);
  if (fromImages.length > 0) return fromImages;
  return listing.image ? [listing.image] : [];
}

function ListingCardGallery({
  listing,
  onOpen,
  preload = false,
}: {
  listing: Listing;
  onOpen: () => void;
  /** First card in the grid: likely LCP on mobile. */
  preload?: boolean;
}) {
  const photos = listingGallery(listing);
  const [index, setIndex] = useState(0);
  const safeIndex = photos.length > 0 ? index % photos.length : 0;
  const current = photos[safeIndex] ?? listing.image;
  const multi = photos.length > 1;

  function go(delta: number, e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!multi) return;
    setIndex((prev) => (prev + delta + photos.length) % photos.length);
  }

  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-muted/40">
      <button
        type="button"
        aria-label={`Ver ${listing.title}`}
        onClick={onOpen}
        className="absolute inset-0 z-0"
      >
        <ListingImage
          src={current}
          alt={listing.alt}
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
          preload={preload && safeIndex === 0}
          className="transition-[opacity,transform] hover:scale-[1.03]"
        />
      </button>

      {multi ? (
        <>
          <button
            type="button"
            aria-label="Foto anterior"
            onClick={(e) => go(-1, e)}
            className="interactive-surface absolute left-2 top-1/2 z-10 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-ink/50 text-white backdrop-blur-md hover:bg-ink/75"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Foto siguiente"
            onClick={(e) => go(1, e)}
            className="interactive-surface absolute right-2 top-1/2 z-10 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-ink/50 text-white backdrop-blur-md hover:bg-ink/75"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
          <div
            className="pointer-events-none absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5"
            aria-hidden
          >
            {photos.map((src, i) => (
              <span
                key={`${src}-${i}`}
                className={cn(
                  "size-1.5 rounded-full",
                  i === safeIndex ? "bg-white" : "bg-white/45",
                )}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

type ListingCardProps = {
  listing: Listing;
  liked: boolean;
  onToggleFavorite: () => void;
  onOpen: () => void;
  /** Primera tarjeta visible: probable LCP en móvil. */
  preload?: boolean;
  className?: string;
};

/** Tarjeta de inmueble (home, destacados y /buscar). */
export function ListingCard({
  listing,
  liked,
  onToggleFavorite,
  onOpen,
  preload = false,
  className,
}: ListingCardProps) {
        const isAlquiler = listingOperation(listing) === "alquiler";
    const opLabel = isAlquiler ? "En alquiler" : "En venta";
    const realtorVerified = listing.ownerRealtorVerified === true;
    const isMusa = listing.ownerIsMusa === true;
    const showAgent = realtorVerified || isMusa;
    const contactNumber =
      listing.contactWhatsapp?.trim() ||
      listing.ownerContactPhone?.trim() ||
      "";
    const wa = contactNumber ? whatsappHref(contactNumber) : null;
    const ig = listing.contactInstagram
      ? instagramHref(listing.contactInstagram)
      : null;
    const price = formatCardPrice(listing);

  return (
      <article
              role="link"
        tabIndex={0}
        aria-label={`${listing.title} — ${opLabel}`}
        onClick={() => onOpen()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen();
          }
        }}
        className={cn(
          "interactive-surface relative cursor-pointer overflow-hidden rounded-2xl bg-card p-3 transition",
          className,
          showAgent
            ? "border border-neon/70 shadow-[0_0_24px_color-mix(in_srgb,var(--neon)_12%,transparent)] hover:border-neon"
            : "border border-border hover:border-neon/35",
        )}
      >
        <div className="relative">
          <ListingCardGallery
            listing={listing}
            onOpen={() => onOpen()}
            preload={preload}
          />
  
          <div className="pointer-events-none absolute left-3 top-3 z-10 flex max-w-[75%] flex-wrap gap-1.5">
            <ListingTrustBadge trustBadge={listing.trustBadge} />
          </div>
  
          <button
            type="button"
            aria-label={
              liked ? "Quitar de favoritos" : "Guardar favorito"
            }
            aria-pressed={liked}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
            className="interactive-surface absolute right-3 top-3 z-20 inline-flex size-9 items-center justify-center rounded-full border border-white/20 bg-ink/45 text-white backdrop-blur-md hover:bg-ink/70"
          >
            <Heart
              className={cn(
                "size-4",
                liked ? "fill-neon text-neon" : "text-white",
              )}
              aria-hidden
            />
          </button>
  
        </div>
  
        <div className="space-y-2 px-1.5 pt-4 pb-2">
          <p className="text-[1.55rem] leading-none font-semibold tracking-tight text-foreground">
            {price.amount}
            {price.suffix ? (
              <span className="ml-1 text-sm font-normal text-muted-foreground">
                {price.suffix}
              </span>
            ) : null}
            <span className="ml-2 text-sm font-normal tracking-normal text-muted-foreground">
              · {isAlquiler ? "Alquiler" : "Venta"}
            </span>
          </p>
          <h3 className="text-lg font-semibold tracking-tight text-foreground">
            {listing.title}
          </h3>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin
              className="size-3.5 shrink-0 text-neon/80"
              aria-hidden
            />
            {listingLocation(listing)}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-sm text-muted-foreground">
            {listing.beds > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <BedDouble className="size-3.5" aria-hidden />
                {listing.beds} hab.
              </span>
            ) : null}
            {listing.beds > 0 && listing.baths > 0 ? (
              <span className="text-[8px] text-muted-foreground/60" aria-hidden>
                ◆
              </span>
            ) : null}
            {listing.baths > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <Bath className="size-3.5" aria-hidden />
                {listing.baths} {listing.baths === 1 ? "baño" : "baños"}
              </span>
            ) : null}
            {(listing.beds > 0 || listing.baths > 0) &&
            listing.areaM2 > 0 ? (
              <span className="text-[8px] text-muted-foreground/60" aria-hidden>
                ◆
              </span>
            ) : null}
            {listing.areaM2 > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <Ruler className="size-3.5" aria-hidden />
                {listing.areaM2} m²
              </span>
            ) : null}
          </div>
        </div>
  
        {showAgent ? (
          <div
            className="mt-2 flex items-center gap-3 border-t border-border/80 px-1.5 pt-3 pb-1"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <div className="relative shrink-0">
              {listing.ownerAvatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={clerkAvatarSrc(listing.ownerAvatarUrl)}
                  alt=""
                  className="size-10 rounded-full object-cover object-top"
                />
              ) : (
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-muted text-sm font-semibold text-foreground">
                  {(listing.ownerName ?? "R").slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="absolute -right-0.5 -bottom-0.5 inline-flex size-4 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-card">
                <Check className="size-2.5 stroke-[3]" aria-hidden />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              {listing.ownerUsername ? (
                <Link
                  href={`/${listing.ownerUsername}`}
                  onClick={(e) => e.stopPropagation()}
                  className="block truncate text-sm font-semibold text-foreground hover:text-neon"
                >
                  {listing.ownerName ?? "Agente Musas"}
                </Link>
              ) : (
                <p className="truncate text-sm font-semibold text-foreground">
                  {listing.ownerName ?? "Agente Musas"}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                {isMusa ? "Musa ✦" : "Agente verificado"}
                {listing.ownerUsername
                  ? ` · @${listing.ownerUsername}`
                  : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {wa ? (
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp del realtor"
                  className="interactive-surface inline-flex size-9 items-center justify-center rounded-full border border-neon/50 text-neon hover:bg-neon/10"
                  onClick={(e) => e.stopPropagation()}
                >
                  <WhatsAppIcon aria-hidden />
                </a>
              ) : null}
              {ig ? (
                <a
                  href={ig}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram del realtor"
                  className="interactive-surface inline-flex size-9 items-center justify-center rounded-full border border-neon/50 text-neon hover:bg-neon/10"
                  onClick={(e) => e.stopPropagation()}
                >
                  <InstagramIcon aria-hidden />
                </a>
              ) : null}
            </div>
          </div>
        ) : null}
      </article>
  );
}
