/**
 * Estado de /buscar en la URL: leer, escribir y aplicar filtros.
 * Sin imports de valores (solo tipos) para poder probarlo con `node --test`.
 */
import type { CityId } from "@/data/cities";
import type { PropertyType } from "@/lib/property-types";

export type SearchOrder = "recomendados" | "recientes" | "precio_asc" | "precio_desc";

export type SearchState = {
  op: "venta" | "alquiler";
  tipo: PropertyType | "all";
  ciudad: CityId | "all";
  q: string;
  sector: string;
  min: number | null;
  max: number | null;
  hab: number | null;
  banos: number | null;
  amin: number | null;
  amax: number | null;
  revisado: boolean;
  favoritos: boolean;
  orden: SearchOrder;
  vista: "lista" | "mapa";
};

export const DEFAULT_SEARCH: SearchState = {
  op: "venta",
  tipo: "all",
  ciudad: "all",
  q: "",
  sector: "",
  min: null,
  max: null,
  hab: null,
  banos: null,
  amin: null,
  amax: null,
  revisado: false,
  favoritos: false,
  orden: "recomendados",
  vista: "lista",
};

type ParamsLike = { get(key: string): string | null };

export type SearchValidators = {
  isCity: (value: string) => boolean;
  isType: (value: string) => boolean;
  /** Presupuesto heredado del home viejo (?presupuesto=120) → tope en USD. */
  legacyBudgetMax?: (op: "venta" | "alquiler", id: string) => number | null;
};

function num(value: string | null): number | null {
  if (value == null || value.trim() === "") return null;
  const n = Number(value.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

const ORDERS: SearchOrder[] = ["recomendados", "recientes", "precio_asc", "precio_desc"];

export function parseSearch(params: ParamsLike, v: SearchValidators): SearchState {
  const op = params.get("op") === "alquiler" ? "alquiler" : "venta";
  const tipo = params.get("tipo");
  const ciudad = params.get("ciudad");
  const orden = params.get("orden") as SearchOrder | null;
  let max = num(params.get("max"));
  const presupuesto = params.get("presupuesto");
  if (max == null && presupuesto && v.legacyBudgetMax) {
    max = v.legacyBudgetMax(op, presupuesto);
  }
  return {
    op,
    tipo: tipo && v.isType(tipo) ? (tipo as PropertyType) : "all",
    ciudad: ciudad && v.isCity(ciudad) ? (ciudad as CityId) : "all",
    q: params.get("q")?.trim() ?? "",
    sector: params.get("sector")?.trim() ?? "",
    min: num(params.get("min")),
    max,
    hab: num(params.get("hab")),
    banos: num(params.get("banos")),
    amin: num(params.get("amin")),
    amax: num(params.get("amax")),
    revisado: params.get("revisado") === "1",
    favoritos: params.get("favoritos") === "1",
    orden: orden && ORDERS.includes(orden) ? orden : "recomendados",
    vista: params.get("vista") === "mapa" ? "mapa" : "lista",
  };
}

/** Query string sin los valores por defecto (URLs cortas y compartibles). */
export function serializeSearch(s: SearchState): string {
  const p = new URLSearchParams();
  if (s.q.trim()) p.set("q", s.q.trim());
  if (s.op === "alquiler") p.set("op", "alquiler");
  if (s.tipo !== "all") p.set("tipo", s.tipo);
  if (s.ciudad !== "all") p.set("ciudad", s.ciudad);
  if (s.sector.trim()) p.set("sector", s.sector.trim());
  const nums = [
    ["min", s.min],
    ["max", s.max],
    ["hab", s.hab],
    ["banos", s.banos],
    ["amin", s.amin],
    ["amax", s.amax],
  ] as const;
  for (const [k, val] of nums) if (val != null) p.set(k, String(val));
  if (s.revisado) p.set("revisado", "1");
  if (s.favoritos) p.set("favoritos", "1");
  if (s.orden !== "recomendados") p.set("orden", s.orden);
  if (s.vista === "mapa") p.set("vista", "mapa");
  return p.toString();
}

export type SearchableListing = {
  id: string;
  priceUsd: number;
  beds: number;
  baths: number;
  areaM2: number;
  updatedAt?: number;
};

/**
 * Filtros que la consulta de Convex no cubre (rangos, mínimos, favoritos)
 * y el orden. Ciudad, tipo, operación, texto y "revisado" ya vienen filtrados.
 */
export function applySearch<T extends SearchableListing>(
  rows: T[],
  s: SearchState,
  favoriteIds?: Set<string>,
): T[] {
  const out = rows.filter((l) => {
    if (s.favoritos && !favoriteIds?.has(l.id)) return false;
    if (s.min != null && l.priceUsd < s.min) return false;
    if (s.max != null && l.priceUsd > s.max) return false;
    if (s.hab != null && l.beds < s.hab) return false;
    if (s.banos != null && l.baths < s.banos) return false;
    if (s.amin != null && l.areaM2 < s.amin) return false;
    if (s.amax != null && l.areaM2 > s.amax) return false;
    return true;
  });
  if (s.orden === "precio_asc") out.sort((a, b) => a.priceUsd - b.priceUsd);
  else if (s.orden === "precio_desc") out.sort((a, b) => b.priceUsd - a.priceUsd);
  else if (s.orden === "recientes")
    out.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  return out;
}

/** Cuántos filtros (además de la operación y el texto) hay activos. */
export function activeFilterCount(s: SearchState): number {
  return [
    s.tipo !== "all",
    s.ciudad !== "all",
    !!s.sector,
    s.min != null || s.max != null,
    s.hab != null,
    s.banos != null,
    s.amin != null || s.amax != null,
    s.revisado,
    s.favoritos,
  ].filter(Boolean).length;
}
