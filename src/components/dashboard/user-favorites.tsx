"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ListingCard } from "@/components/listings/listing-card";
import { useAuthFavorites } from "@/hooks/use-auth-favorites";
import { useListingCards } from "@/hooks/use-search-listings";

/** Mi panel → Favoritos: los inmuebles que guardaste con el corazón. */
export function UserFavorites() {
  const router = useRouter();
  const { listings, loading } = useListingCards({});
  const { isFavorite, toggleFavorite, ready } = useAuthFavorites();
  const saved = listings.filter((l) => isFavorite(l.id));

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">
        Favoritos
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Los inmuebles que guardaste. Si uno se vende o se pausa, deja de aparecer aquí.
      </p>
      {loading || !ready ? (
        <p className="mt-8 text-sm text-muted-foreground">Cargando…</p>
      ) : saved.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground">
          Aún no guardas inmuebles. Toca el corazón en cualquier ficha de{" "}
          <Link href="/buscar" className="text-neon hover:underline">
            Buscar
          </Link>
          .
        </p>
      ) : (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {saved.map((l) => (
            <li key={l.id}>
              <ListingCard
                listing={l}
                liked
                onToggleFavorite={() => void toggleFavorite(l.id)}
                onOpen={() => router.push(`/inmuebles/${l.slug}`)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
