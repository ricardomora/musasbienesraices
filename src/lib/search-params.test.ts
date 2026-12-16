import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  DEFAULT_SEARCH,
  activeFilterCount,
  applySearch,
  parseSearch,
  serializeSearch,
} from "./search-params.ts";

const v = {
  isCity: (c: string) => ["caracas", "valencia"].includes(c),
  isType: (t: string) => ["apartamentos", "casas"].includes(t),
  legacyBudgetMax: (_op: "venta" | "alquiler", id: string) =>
    id === "120" ? 120_000 : null,
};

test("parseSearch ignora valores inválidos y usa los por defecto", () => {
  const s = parseSearch(new URLSearchParams("tipo=castillo&ciudad=marte&orden=x&min=-3"), v);
  assert.deepEqual(s, DEFAULT_SEARCH);
});

test("ida y vuelta: serializeSearch → parseSearch conserva el estado", () => {
  const s = {
    ...DEFAULT_SEARCH,
    op: "alquiler" as const,
    tipo: "casas" as const,
    ciudad: "caracas" as const,
    q: "altamira",
    min: 500,
    max: 1200,
    hab: 2,
    banos: 1,
    amin: 60,
    revisado: true,
    orden: "precio_asc" as const,
    vista: "mapa" as const,
  };
  assert.deepEqual(parseSearch(new URLSearchParams(serializeSearch(s)), v), s);
  assert.equal(serializeSearch(DEFAULT_SEARCH), "");
});

test("el presupuesto del home viejo se convierte en precio máximo", () => {
  assert.equal(parseSearch(new URLSearchParams("presupuesto=120"), v).max, 120_000);
});

test("applySearch filtra por rangos y mínimos y ordena por precio", () => {
  const rows = [
    { id: "a", priceUsd: 90_000, beds: 2, baths: 1, areaM2: 70, updatedAt: 1 },
    { id: "b", priceUsd: 150_000, beds: 3, baths: 2, areaM2: 120, updatedAt: 3 },
    { id: "c", priceUsd: 60_000, beds: 1, baths: 1, areaM2: 45, updatedAt: 2 },
  ];
  const ids = (s: Partial<typeof DEFAULT_SEARCH>, fav?: Set<string>) =>
    applySearch(rows, { ...DEFAULT_SEARCH, ...s }, fav).map((r) => r.id);
  assert.deepEqual(ids({}), ["a", "b", "c"]);
  assert.deepEqual(ids({ hab: 2 }), ["a", "b"]);
  assert.deepEqual(ids({ min: 70_000, max: 100_000 }), ["a"]);
  assert.deepEqual(ids({ amin: 50, amax: 100 }), ["a"]);
  assert.deepEqual(ids({ orden: "precio_asc" }), ["c", "a", "b"]);
  assert.deepEqual(ids({ orden: "precio_desc" }), ["b", "a", "c"]);
  assert.deepEqual(ids({ orden: "recientes" }), ["b", "c", "a"]);
  assert.deepEqual(ids({ favoritos: true }, new Set(["c"])), ["c"]);
});

test("activeFilterCount cuenta rangos como un solo filtro", () => {
  assert.equal(activeFilterCount({ ...DEFAULT_SEARCH, min: 1, max: 2, hab: 3 }), 2);
});
