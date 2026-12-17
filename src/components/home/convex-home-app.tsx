"use client";

import { signInHref } from "@/lib/clerk-redirect";

import { useCallback, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { useAuthFavorites } from "@/hooks/use-auth-favorites";
import { useListingCards } from "@/hooks/use-search-listings";
import { FeaturedListings, pickFeatured } from "./featured-listings";
import { HeroSearch } from "./hero-search";
import { HomeHeader } from "./home-header";
import { HomeSections } from "./home-sections";
import { HowItWorks } from "./how-it-works";

/** Filtros que el home viejo ponía en la URL; ahora viven en /buscar. */
const LEGACY_SEARCH_KEYS = [
  "ciudad",
  "tipo",
  "op",
  "presupuesto",
  "favoritos",
  "q",
  "sector",
  "revisado",
  "vista",
];

export function ConvexHomeApp() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isSignedIn } = useAuth();
  const { count, isFavorite, toggleFavorite } = useAuthFavorites();

  // Enlaces viejos como /?ciudad=caracas&vista=mapa siguen funcionando.
  useEffect(() => {
    if (LEGACY_SEARCH_KEYS.some((k) => searchParams.has(k))) {
      router.replace(`/buscar?${searchParams.toString()}`);
    }
  }, [router, searchParams]);

  const { listings, loading } = useListingCards({});
  const featured = useMemo(() => pickFeatured(listings), [listings]);

  const goPublish = useCallback(() => {
    router.push(isSignedIn ? "/publicar" : signInHref("/publicar"));
  }, [isSignedIn, router]);

  return (
    <main className="theme-araguaney flex-1 bg-background">
      <HomeHeader favoriteCount={count} onPublish={goPublish} />
      <HeroSearch favoriteCount={count} />
      <FeaturedListings
        listings={featured}
        loading={loading}
        isFavorite={isFavorite}
        onToggleFavorite={(id) => {
          void toggleFavorite(id);
        }}
      />
      <HomeSections />
      <HowItWorks productLive onPublish={goPublish} />
    </main>
  );
}
