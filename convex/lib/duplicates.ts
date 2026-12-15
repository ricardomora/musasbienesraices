import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/** §10.2: distancia máxima (m) para considerar el mismo inmueble. */
export const DUPLICATE_RADIUS_M = 30;
/** §10.2: tolerancia de m² (±5 %). */
export const DUPLICATE_AREA_TOLERANCE = 0.05;

function hasPin(l: Pick<Doc<"listings">, "lat" | "lng">) {
  return (
    typeof l.lat === "number" &&
    typeof l.lng === "number" &&
    Number.isFinite(l.lat) &&
    Number.isFinite(l.lng)
  );
}

/** Distancia en metros (haversine). */
export function distanceM(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function areaClose(a: number, b: number) {
  if (a <= 0 || b <= 0) return a === b;
  return Math.abs(a - b) <= Math.max(a, b) * DUPLICATE_AREA_TOLERANCE;
}

function normalize(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Busca un inmueble publicado o pausado de OTRO usuario que parezca el mismo:
 * mismo cityId + type + operación; con pin ≤ 30 m y m² ±5 %; sin pin, mismo
 * sector + m² ±5 % + mismas habitaciones y baños.
 */
export async function findDuplicateListing(
  ctx: QueryCtx | MutationCtx,
  candidate: Doc<"listings">,
) {
  const op = candidate.operationType ?? "venta";
  const sameCity = [
    ...(await ctx.db
      .query("listings")
      .withIndex("by_city_status", (q) =>
        q.eq("cityId", candidate.cityId).eq("status", "published"),
      )
      .collect()),
    ...(await ctx.db
      .query("listings")
      .withIndex("by_city_status", (q) =>
        q.eq("cityId", candidate.cityId).eq("status", "paused"),
      )
      .collect()),
  ];
  for (const other of sameCity) {
    if (other._id === candidate._id) continue;
    if (other.ownerId === candidate.ownerId) continue;
    if (other.type !== candidate.type) continue;
    if ((other.operationType ?? "venta") !== op) continue;
    if (!areaClose(other.areaM2, candidate.areaM2)) continue;
    if (hasPin(candidate) && hasPin(other)) {
      const d = distanceM(
        { lat: candidate.lat!, lng: candidate.lng! },
        { lat: other.lat!, lng: other.lng! },
      );
      if (d <= DUPLICATE_RADIUS_M) return other;
    } else if (
      normalize(other.neighborhood) === normalize(candidate.neighborhood) &&
      other.beds === candidate.beds &&
      other.baths === candidate.baths
    ) {
      return other;
    }
  }
  return null;
}
