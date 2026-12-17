import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { fetchQuery } from "convex/nextjs";
import { api } from "../../../../convex/_generated/api";
import { ListingDetailShell } from "@/components/listings/listing-detail-shell";
import { BACKEND_CONFIGURED } from "@/lib/backend";
import { formatPrice } from "@/lib/money";
import { PROPERTY_TYPE_LABELS, type PropertyType } from "@/lib/property-types";
import { cityName } from "@/data/cities";
import { shareImageUrl, shareSnippet } from "@/lib/share-metadata";

type Props = { params: Promise<{ slug: string }> };

const FALLBACK: Metadata = {
  title: "Inmueble",
  description: "Ficha de inmueble en Musas — Venezuela, precios en USD.",
};

/**
 * Vista previa al compartir la ficha: título, precio, datos clave y la
 * primera foto. Solo fichas publicadas (la consulta sin sesión no ve borradores).
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!BACKEND_CONFIGURED) return FALLBACK;
  const { slug } = await params;
  // Datos en vivo: se consultan en cada petición (no en el prerender).
  await connection();
  const listing = await fetchQuery(api.listings.getBySlug, { slug }).catch(
    () => null,
  );
  if (!listing) return FALLBACK;

  const price = formatPrice(listing.priceUsd, listing.operationType);
  const place = [listing.neighborhood, cityName(listing.cityId)]
    .filter(Boolean)
    .join(", ");
  const facts = [
    PROPERTY_TYPE_LABELS[listing.type as PropertyType],
    listing.beds ? `${listing.beds} hab.` : null,
    listing.baths ? `${listing.baths} baños` : null,
    listing.areaM2 ? `${listing.areaM2} m²` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const title = `${listing.title} · ${price}`;
  const description = shareSnippet(
    [facts, place, listing.description].filter(Boolean).join(" — "),
  );
  const image = shareImageUrl(listing.images[0]);
  const url = `/inmuebles/${listing.slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      locale: "es_VE",
      siteName: "Musas Bienes Raíces",
      images: [{ url: image, width: 1200, alt: listing.title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/** Dynamic slug pages may block Instant Navigation while Cache Components + Clerk settle. */
export const instant = false;

async function ListingBody({ params }: Props) {
  const { slug } = await params;
  return <ListingDetailShell slug={slug} />;
}

export default function ListingPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
          Cargando ficha…
        </main>
      }
    >
      <ListingBody params={params} />
    </Suspense>
  );
}
