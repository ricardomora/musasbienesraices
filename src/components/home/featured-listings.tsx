"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Listing } from "@/data/listings";
import { ListingCard } from "@/components/listings/listing-card";
import { cn } from "@/lib/utils";

const MAX_FEATURED = 6;

/**
 * Los destacados: primero los de Musas, luego los "Revisado por Musas" y
 * después los más recientes. La consulta ya llega con Musas primero y por
 * fecha; aquí solo subimos los revisados dentro de cada grupo (orden estable).
 */
export function pickFeatured(listings: Listing[]): Listing[] {
  const rank = (l: Listing) =>
    (l.ownerIsMusa ? 2 : 0) + (l.trustBadge === "musas_reviewed" ? 1 : 0);
  return listings
    .map((l, i) => ({ l, i }))
    .sort((a, b) => rank(b.l) - rank(a.l) || a.i - b.i)
    .slice(0, MAX_FEATURED)
    .map(({ l }) => l);
}

type FeaturedListingsProps = {
  listings: Listing[];
  loading: boolean;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
};

/** Home → "Destacados": carrusel de hasta 6 tarjetas y enlace a /buscar. */
export function FeaturedListings({
  listings,
  loading,
  isFavorite,
  onToggleFavorite,
}: FeaturedListingsProps) {
  const router = useRouter();
  const trackRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const updateEdges = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    updateEdges();
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, [updateEdges, listings.length]);

  const scrollByCard = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector("li");
    const step = card ? card.getBoundingClientRect().width + 24 : el.clientWidth;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * step, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <section
      id="inmuebles"
      aria-labelledby="destacados-titulo"
      className="scroll-mt-24 bg-background pt-4 pb-4 lg:pt-6 lg:pb-8"
    >
      <div className="mx-auto w-full max-w-[96rem] px-5 sm:px-8 lg:px-12 xl:px-16">
        <div className="flex items-end justify-between gap-4">
          <h2
            id="destacados-titulo"
            className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
          >
            Destacados
          </h2>
          <div className="flex items-center gap-3">
            <Link
              href="/buscar"
              className="text-sm font-semibold text-foreground underline underline-offset-4 hover:text-[color:var(--neon)]"
            >
              Ver todos los inmuebles
            </Link>
            <div className="hidden gap-2 md:flex">
              <button
                type="button"
                onClick={() => scrollByCard(-1)}
                disabled={edges.start}
                aria-label="Destacados anteriores"
                aria-controls="destacados-lista"
                className="inline-flex size-10 items-center justify-center rounded-full border border-border text-foreground hover:bg-[color:var(--sage)] disabled:opacity-35 dark:hover:bg-white/5"
              >
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                disabled={edges.end}
                aria-label="Destacados siguientes"
                aria-controls="destacados-lista"
                className="inline-flex size-10 items-center justify-center rounded-full border border-border text-foreground hover:bg-[color:var(--sage)] disabled:opacity-35 dark:hover:bg-white/5"
              >
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <p className="py-16 text-center text-muted-foreground">Cargando inmuebles…</p>
        ) : listings.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-border px-6 py-12 text-center">
            <p className="text-lg font-semibold text-foreground">
              Todavía no hay inmuebles publicados.
            </p>
            <Link
              href="/publicar"
              className="mt-5 inline-flex h-10 items-center rounded-full bg-[color:var(--avila)] px-5 text-sm font-semibold text-white"
            >
              Publicar un inmueble
            </Link>
          </div>
        ) : (
          <ul
            id="destacados-lista"
            ref={trackRef}
            onScroll={updateEdges}
            aria-label="Inmuebles destacados"
            className="no-scrollbar -mx-5 mt-3 flex snap-x snap-mandatory gap-6 overflow-x-auto overflow-y-hidden scroll-px-5 px-5 py-2 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:-mx-12 lg:scroll-px-12 lg:px-12 xl:-mx-16 xl:scroll-px-16 xl:px-16"
          >
            {listings.map((listing, i) => (
              <li
                key={listing.id}
                className={cn(
                  "w-[85%] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/2)] xl:w-[calc((100%-3rem)/3)]",
                )}
              >
                <ListingCard
                  listing={listing}
                  liked={isFavorite(listing.id)}
                  onToggleFavorite={() => onToggleFavorite(listing.id)}
                  onOpen={() => router.push(`/inmuebles/${listing.slug}`)}
                  preload={i === 0}
                  className="h-full"
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
