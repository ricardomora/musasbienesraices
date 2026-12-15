"use client";

import { useMemo } from "react";
import type { CityId } from "@/data/cities";
import type { Listing, OperationType, PropertyType } from "@/data/listings";
import { usePublishedListings } from "@/hooks/use-musas-listings";

/**
 * Inmuebles publicados como `Listing` (lo que usan las tarjetas y el mapa).
 * Los filtros que pasan aquí se resuelven en Convex.
 */
export function useListingCards(filters: {
  cityId?: CityId | "all";
  type?: PropertyType | "all";
  operationType?: OperationType | "all";
  q?: string;
  sector?: string;
  verifiedOnly?: boolean;
}) {
  const { listings: published, loading } = usePublishedListings(filters);
  const listings: Listing[] = useMemo(
    () =>
      published.map(({ source: _source, ...p }) => ({
        ...p,
        cityId: p.cityId as CityId,
      })),
    [published],
  );
  return { listings, loading };
}
