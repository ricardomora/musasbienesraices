import { cityName, type CityId } from "./cities";
import { formatPrice } from "@/lib/money";
import type { PropertyType } from "@/lib/property-types";

export type { PropertyType } from "@/lib/property-types";
export { formatUsd } from "@/lib/money";
export type OperationType = "venta" | "alquiler";

export type Listing = {
  id: string;
  slug: string;
  type: PropertyType;
  operationType?: OperationType;
  cityId: CityId;
  neighborhood: string;
  title: string;
  badge?: string;
  /** Soft trust badge after admin review (not a gate to publish). */
  trustBadge?: "none" | "musas_reviewed";
  contactWhatsapp?: string;
  contactInstagram?: string;
  /** Enriched from owner when listing comes from Convex. */
  ownerName?: string;
  ownerAvatarUrl?: string;
  ownerRealtorVerified?: boolean;
  /** Paso 2: nivel Musa y página pública /<username>. */
  ownerIsMusa?: boolean;
  ownerUsername?: string | null;
  ownerContactPhone?: string;
  priceUsd: number;
  beds: number;
  baths: number;
  areaM2: number;
  lotM2?: number;
  image: string;
  images?: string[];
  alt: string;
  description: string;
  administrationUsd: number;
  features: string[];
  lat?: number;
  lng?: number;
  /** Última actualización (Convex), para ordenar por recientes. */
  updatedAt?: number;
};

export type BudgetOption = {
  id: string;
  label: string;
  maxUsd: number | null;
};

export const BUDGET_OPTIONS: BudgetOption[] = [
  { id: "any", label: "Cualquier precio (USD)", maxUsd: null },
  { id: "80", label: "Hasta USD 80.000", maxUsd: 80_000 },
  { id: "120", label: "Hasta USD 120.000", maxUsd: 120_000 },
  { id: "150", label: "Hasta USD 150.000", maxUsd: 150_000 },
  { id: "250", label: "Hasta USD 250.000", maxUsd: 250_000 },
  { id: "400", label: "Hasta USD 400.000", maxUsd: 400_000 },
  { id: "600", label: "Hasta USD 600.000", maxUsd: 600_000 },
  { id: "900", label: "Hasta USD 900.000", maxUsd: 900_000 },
];

/** Bandas para alquiler (USD / mes). */
export const RENT_BUDGET_OPTIONS: BudgetOption[] = [
  { id: "any", label: "Cualquier renta (USD/mes)", maxUsd: null },
  { id: "r400", label: "Hasta USD 400/mes", maxUsd: 400 },
  { id: "r600", label: "Hasta USD 600/mes", maxUsd: 600 },
  { id: "r800", label: "Hasta USD 800/mes", maxUsd: 800 },
  { id: "r1200", label: "Hasta USD 1.200/mes", maxUsd: 1_200 },
  { id: "r2000", label: "Hasta USD 2.000/mes", maxUsd: 2_000 },
  { id: "r3500", label: "Hasta USD 3.500/mes", maxUsd: 3_500 },
];

export function budgetsForOperation(
  operation: OperationType | "all",
): BudgetOption[] {
  return operation === "alquiler" ? RENT_BUDGET_OPTIONS : BUDGET_OPTIONS;
}

export function listingOperation(
  listing: Pick<Listing, "operationType">,
): OperationType {
  return listing.operationType ?? "venta";
}

export function formatListingPrice(
  listing: Pick<Listing, "priceUsd" | "operationType">,
): string {
  return formatPrice(listing.priceUsd, listingOperation(listing));
}

export function listingLocation(listing: Listing): string {
  return `${listing.neighborhood}, ${cityName(listing.cityId)}`;
}
