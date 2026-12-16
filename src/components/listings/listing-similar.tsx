"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { cityName, type CityId } from "@/data/cities";
import type { OperationType, PropertyType } from "@/data/listings";
import { useAuthFavorites } from "@/hooks/use-auth-favorites";
import { useListingCards } from "@/hooks/use-search-listings";
import { ListingCard } from "@/components/listings/listing-card";

const MAX_SIMILAR = 3;

/** "Otros en la zona": misma ciudad; primero el mismo tipo y operación. */
export function ListingSimilar({
  currentId,
  cityId,
  type,
  operationType,
}: {
  currentId: string;
  cityId: string;
  type: PropertyType;
  operationType: OperationType;
}) {
  const router = useRouter();
  const { isFavorite, toggleFavorite } = useAuthFavorites();
  const { listings } = useListingCards({ cityId: cityId as CityId });

  const similar = useMemo(() => {
    const rank = (l: (typeof listings)[number]) =>
      (l.type === type ? 2 : 0) + ((l.operationType ?? "venta") === operationType ? 1 : 0);
    return listings
      .filter((l) => l.id !== currentId)
      .map((l, i) => ({ l, i }))
      .sort((a, b) => rank(b.l) - rank(a.l) || a.i - b.i)
      .slice(0, MAX_SIMILAR)
      .map(({ l }) => l);
  }, [listings, currentId, type, operationType]);

  if (similar.length === 0) return null;
  const city = cityName(cityId as CityId);

  return (
    <section className="mt-20 border-t border-border pt-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-[family-name:var(--font-bricolage)] text-[1.75rem] leading-tight font-bold tracking-[-0.8px] text-foreground lg:text-[34px]">
          Otros en {city}
        </h2>
        <Link
          href={`/buscar?ciudad=${encodeURIComponent(cityId)}`}
          className="interactive-surface inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          Ver todos en {city}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {similar.map((l) => (
          <li key={l.id}>
            <ListingCard
              listing={l}
              liked={isFavorite(l.id)}
              onToggleFavorite={() => void toggleFavorite(l.id)}
              onOpen={() => router.push(`/inmuebles/${l.slug}`)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
