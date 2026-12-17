"use client";

import { signInHref } from "@/lib/clerk-redirect";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { LayoutGrid, Map, Search, SlidersHorizontal, X } from "lucide-react";
import { CITIES, cityName } from "@/data/cities";
import { budgetsForOperation } from "@/data/listings";
import {
  PROPERTY_TYPES,
  PROPERTY_TYPE_PLURAL,
  isPropertyType,
} from "@/lib/property-types";
import {
  DEFAULT_SEARCH,
  activeFilterCount,
  applySearch,
  parseSearch,
  serializeSearch,
  type SearchOrder,
  type SearchState,
} from "@/lib/search-params";
import { formatUsd } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useAuthFavorites } from "@/hooks/use-auth-favorites";
import { useListingCards } from "@/hooks/use-search-listings";
import { ListingCard } from "@/components/listings/listing-card";
import { ListingsMapLazy } from "@/components/explore/listings-map-lazy";
import { HomeHeader } from "@/components/home/home-header";
import { HowItWorks } from "@/components/home/how-it-works";

const PAGE_SIZE = 12;

const validators = {
  isCity: (c: string) => CITIES.some((city) => city.id === c),
  isType: isPropertyType,
  legacyBudgetMax: (op: "venta" | "alquiler", id: string) =>
    budgetsForOperation(op).find((b) => b.id === id)?.maxUsd ?? null,
};

const ORDER_LABELS: Record<SearchOrder, string> = {
  recomendados: "Recomendados",
  recientes: "Más recientes",
  precio_asc: "Precio: menor a mayor",
  precio_desc: "Precio: mayor a menor",
};

const fieldBase =
  "h-11 w-full rounded-xl border border-border bg-background px-3 text-[15px] text-foreground outline-none focus-visible:border-[color:var(--avila)] dark:focus-visible:border-[color:var(--araguaney)]";

export function SearchApp() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { isSignedIn } = useAuth();
  const { count, favoriteSet, isFavorite, toggleFavorite } = useAuthFavorites();

  const urlKey = params.toString();
  const s = useMemo(
    () => parseSearch(new URLSearchParams(urlKey), validators),
    [urlKey],
  );

  const setSearch = useCallback(
    (patch: Partial<SearchState>, mode: "replace" | "push" = "replace") => {
      const qs = serializeSearch({ ...s, ...patch });
      const href = qs ? `${pathname}?${qs}` : pathname;
      if (mode === "push") router.push(href, { scroll: false });
      else router.replace(href, { scroll: false });
    },
    [s, pathname, router],
  );

  const { listings: rows, loading } = useListingCards({
    cityId: s.ciudad,
    type: s.tipo,
    operationType: s.favoritos ? undefined : s.op,
    q: s.q,
    sector: s.sector,
    verifiedOnly: s.revisado,
  });
  const results = useMemo(
    () => applySearch(rows, s, favoriteSet),
    [rows, s, favoriteSet],
  );

  // "Cargar más": se reinicia cuando cambian los filtros.
  const [shown, setShown] = useState({ key: urlKey, n: PAGE_SIZE });
  const visibleCount = shown.key === urlKey ? shown.n : PAGE_SIZE;

  const [sheetOpen, setSheetOpen] = useState(false);
  const nFilters = activeFilterCount(s);

  const chips = activeChips(s);
  const clearAll = () =>
    setSearch({ ...DEFAULT_SEARCH, op: s.op, q: "", vista: s.vista }, "push");

  return (
    <main className="theme-araguaney flex-1 bg-background">
      <HomeHeader
        favoriteCount={count}
        onPublish={() => router.push(isSignedIn ? "/publicar" : signInHref("/publicar"))}
      />

      <div className="border-b border-border">
        <div className="mx-auto flex w-full max-w-[96rem] flex-col gap-5 px-5 pt-8 pb-6 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-12 xl:px-16">
          <div className="w-full max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Buscar inmuebles
            </h1>
            <SearchBox
              key={s.q}
              initial={s.q}
              onSubmit={(q) => setSearch({ q }, "push")}
            />
          </div>
          <ViewToggle value={s.vista} onChange={(vista) => setSearch({ vista })} />
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-[96rem] gap-8 px-5 py-6 sm:px-8 lg:grid-cols-[18rem_1fr] lg:px-12 xl:px-16">
        <aside className="hidden lg:block" aria-label="Filtros">
          <div className="sticky top-6 rounded-2xl border border-border p-5">
            <Filters s={s} onChange={setSearch} />
          </div>
        </aside>

        <section aria-label="Resultados" className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground lg:hidden"
              aria-haspopup="dialog"
            >
              <SlidersHorizontal className="size-4" aria-hidden />
              Filtros{nFilters > 0 ? ` (${nFilters})` : ""}
            </button>
            <p className="order-last w-full text-sm text-muted-foreground sm:order-none sm:w-auto" aria-live="polite">
              {loading
                ? "Buscando…"
                : `${results.length} inmueble${results.length === 1 ? "" : "s"} encontrado${results.length === 1 ? "" : "s"}`}
            </p>
            <label className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
              <span className="hidden sm:inline">Ordenar</span>
              <select
                value={s.orden}
                onChange={(e) => setSearch({ orden: e.target.value as SearchOrder })}
                className="h-10 rounded-full border border-border bg-background pl-4 text-sm text-foreground"
                aria-label="Ordenar resultados"
              >
                {Object.entries(ORDER_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {chips.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Filtros activos">
              {chips.map((chip) => (
                <li key={chip.label}>
                  <button
                    type="button"
                    onClick={() => setSearch(chip.clear)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[color:var(--sage)] px-3 text-sm text-[color:var(--avila)] hover:bg-[#ecdfcb] dark:bg-white/10 dark:text-white"
                    aria-label={`Quitar filtro: ${chip.label}`}
                  >
                    {chip.label}
                    <X className="size-3.5" aria-hidden />
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={clearAll}
                  className="inline-flex h-8 items-center px-2 text-sm font-medium text-foreground underline underline-offset-4"
                >
                  Quitar filtros
                </button>
              </li>
            </ul>
          ) : null}

          {loading ? (
            <p className="py-20 text-center text-muted-foreground">Cargando inmuebles…</p>
          ) : results.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-border px-6 py-14 text-center">
              <p className="text-lg font-semibold text-foreground">
                {s.favoritos
                  ? "Todavía no tienes favoritos con estos filtros."
                  : "No hay inmuebles con esos filtros."}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Prueba con otra zona, otro tipo o un rango de precio más amplio.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-6 inline-flex h-10 items-center rounded-full bg-[color:var(--avila)] px-5 text-sm font-semibold text-white dark:bg-[color:var(--araguaney)] dark:text-[color:var(--avila)]"
              >
                Quitar filtros
              </button>
            </div>
          ) : s.vista === "mapa" ? (
            <ListingsMapLazy
              listings={results}
              national={results.length > 3}
              className="mt-6 h-[min(72vh,640px)] w-full overflow-hidden rounded-2xl border border-border"
            />
          ) : (
            <>
              <ul className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {results.slice(0, visibleCount).map((listing, i) => (
                  <li key={listing.id}>
                    <ListingCard
                      listing={listing}
                      liked={isFavorite(listing.id)}
                      onToggleFavorite={() => void toggleFavorite(listing.id)}
                      onOpen={() => router.push(`/inmuebles/${listing.slug}`)}
                      preload={i === 0}
                      className="h-full"
                    />
                  </li>
                ))}
              </ul>
              {results.length > visibleCount ? (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    onClick={() => setShown({ key: urlKey, n: visibleCount + PAGE_SIZE })}
                    className="inline-flex h-11 items-center rounded-full border-2 border-[color:var(--avila)] px-6 text-sm font-semibold text-[color:var(--avila)] hover:bg-[color:var(--sage)] dark:border-[color:var(--araguaney)] dark:text-[color:var(--araguaney)] dark:hover:bg-white/5"
                  >
                    Cargar más ({results.length - visibleCount} restantes)
                  </button>
                </div>
              ) : null}
            </>
          )}
        </section>
      </div>

      {sheetOpen ? (
        <FilterSheet onClose={() => setSheetOpen(false)} resultCount={results.length}>
          <Filters s={s} onChange={setSearch} />
        </FilterSheet>
      ) : null}

      <HowItWorks productLive />
    </main>
  );
}

function SearchBox({ initial, onSubmit }: { initial: string; onSubmit: (q: string) => void }) {
  const [q, setQ] = useState(initial);
  return (
    <form
      role="search"
      className="mt-5 flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(q.trim());
      }}
    >
      <label className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-xl bg-[#faf5ec] px-4 dark:bg-white/10">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="sr-only">Buscar por zona o título</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Zona, urbanización o título"
          className="w-full min-w-0 bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>
      <button
        type="submit"
        className="inline-flex h-12 shrink-0 items-center rounded-xl bg-[color:var(--avila)] px-5 text-[15px] font-semibold text-white hover:bg-[#4f0d1e] sm:px-7 dark:bg-[color:var(--araguaney)] dark:text-[color:var(--avila)]"
      >
        Buscar
      </button>
    </form>
  );
}

function ViewToggle({
  value,
  onChange,
}: {
  value: "lista" | "mapa";
  onChange: (v: "lista" | "mapa") => void;
}) {
  const btn = (v: "lista" | "mapa", label: string, icon: ReactNode) => (
    <button
      type="button"
      aria-pressed={value === v}
      onClick={() => onChange(v)}
      className={cn(
        "inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium",
        value === v
          ? "bg-[color:var(--avila)] text-white dark:bg-[color:var(--araguaney)] dark:text-[color:var(--avila)]"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {icon}
      {label}
    </button>
  );
  return (
    <div className="inline-flex shrink-0 self-start rounded-full border border-border p-1 lg:self-auto" role="group" aria-label="Vista">
      {btn("lista", "Lista", <LayoutGrid className="size-4" aria-hidden />)}
      {btn("mapa", "Mapa", <Map className="size-4" aria-hidden />)}
    </div>
  );
}

function Filters({
  s,
  onChange,
}: {
  s: SearchState;
  onChange: (patch: Partial<SearchState>) => void;
}) {
  return (
    <div className="space-y-6">
      <FilterGroup title="Operación">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Operación">
          {(
            [
              ["venta", "En venta"],
              ["alquiler", "En alquiler"],
            ] as const
          ).map(([op, label]) => (
            <button
              key={op}
              type="button"
              role="radio"
              aria-checked={s.op === op && !s.favoritos}
              onClick={() => onChange({ op, favoritos: false, min: null, max: null })}
              className={cn(
                "h-10 rounded-xl text-sm font-medium",
                s.op === op && !s.favoritos
                  ? "bg-[color:var(--araguaney)] text-[color:var(--avila)]"
                  : "bg-[color:var(--sage)] text-[color:var(--avila)] hover:bg-[#ecdfcb] dark:bg-white/10 dark:text-white",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </FilterGroup>

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5 text-sm font-medium text-foreground">
        Solo “Revisado por Musas”
        <input
          type="checkbox"
          checked={s.revisado}
          onChange={(e) => onChange({ revisado: e.target.checked })}
          className="size-5 accent-[color:var(--avila)]"
        />
      </label>

      <FilterGroup title="Tipo de inmueble" htmlFor="f-tipo">
        <select
          id="f-tipo"
          value={s.tipo}
          onChange={(e) => onChange({ tipo: e.target.value as SearchState["tipo"] })}
          className={fieldBase}
        >
          <option value="all">Todos los tipos</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {PROPERTY_TYPE_PLURAL[t]}
            </option>
          ))}
        </select>
      </FilterGroup>

      <FilterGroup title="Zona">
        <select
          aria-label="Ciudad"
          value={s.ciudad}
          onChange={(e) =>
            onChange({ ciudad: e.target.value as SearchState["ciudad"], sector: "" })
          }
          className={fieldBase}
        >
          <option value="all">Todas las ciudades</option>
          {CITIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <TextField
          key={`sector-${s.sector}`}
          label="Sector o urbanización"
          initial={s.sector}
          onCommit={(sector) => onChange({ sector })}
          className="mt-2"
        />
      </FilterGroup>

      <FilterGroup title={s.op === "alquiler" ? "Renta mensual (USD)" : "Precio (USD)"}>
        <RangeFields
          min={s.min}
          max={s.max}
          onCommit={(min, max) => onChange({ min, max })}
        />
      </FilterGroup>

      <FilterGroup title="Habitaciones mín.">
        <MinPicker value={s.hab} onChange={(hab) => onChange({ hab })} label="habitaciones" />
      </FilterGroup>

      <FilterGroup title="Baños mín.">
        <MinPicker value={s.banos} onChange={(banos) => onChange({ banos })} label="baños" />
      </FilterGroup>

      <FilterGroup title="Área (m²)">
        <RangeFields
          min={s.amin}
          max={s.amax}
          onCommit={(amin, amax) => onChange({ amin, amax })}
        />
      </FilterGroup>
    </div>
  );
}

function FilterGroup({
  title,
  htmlFor,
  children,
}: {
  title: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div>
      {htmlFor ? (
        <label htmlFor={htmlFor} className="mb-2 block text-sm font-semibold text-foreground">
          {title}
        </label>
      ) : (
        <p className="mb-2 text-sm font-semibold text-foreground">{title}</p>
      )}
      {children}
    </div>
  );
}

function MinPicker({
  value,
  onChange,
  label,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  label: string;
}) {
  return (
    <div className="grid grid-cols-5 gap-2" role="group" aria-label={`Mínimo de ${label}`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-pressed={value === n}
          onClick={() => onChange(value === n ? null : n)}
          className={cn(
            "h-10 rounded-xl border text-sm font-medium",
            value === n
              ? "border-[color:var(--avila)] bg-[color:var(--avila)] text-white dark:border-[color:var(--araguaney)] dark:bg-[color:var(--araguaney)] dark:text-[color:var(--avila)]"
              : "border-border text-foreground hover:bg-[color:var(--sage)] dark:hover:bg-white/5",
          )}
        >
          {n === 5 ? "5+" : n}
        </button>
      ))}
    </div>
  );
}

function parseNum(raw: string): number | null {
  const n = Number(raw.replace(/\./g, "").replace(",", "."));
  return raw.trim() !== "" && Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

/** Mín/máx: se aplica al salir del campo o con Enter, no en cada tecla. */
function RangeFields({
  min,
  max,
  onCommit,
}: {
  min: number | null;
  max: number | null;
  onCommit: (min: number | null, max: number | null) => void;
}) {
  const [lo, setLo] = useState(min?.toString() ?? "");
  const [hi, setHi] = useState(max?.toString() ?? "");
  const [synced, setSynced] = useState({ min, max });
  if (synced.min !== min || synced.max !== max) {
    setSynced({ min, max });
    setLo(min?.toString() ?? "");
    setHi(max?.toString() ?? "");
  }
  const commit = () => {
    const a = parseNum(lo);
    const b = parseNum(hi);
    if (a !== min || b !== max) onCommit(a, b);
  };
  const input = (value: string, set: (v: string) => void, label: string) => (
    <input
      inputMode="numeric"
      value={value}
      onChange={(e) => set(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
      }}
      placeholder={label}
      aria-label={label}
      className={fieldBase}
    />
  );
  return (
    <div className="flex items-center gap-2">
      {input(lo, setLo, "Mín")}
      <span className="text-muted-foreground" aria-hidden>
        –
      </span>
      {input(hi, setHi, "Máx")}
    </div>
  );
}

function TextField({
  label,
  initial,
  onCommit,
  className,
}: {
  label: string;
  initial: string;
  onCommit: (v: string) => void;
  className?: string;
}) {
  const [v, setV] = useState(initial);
  const commit = () => {
    if (v.trim() !== initial) onCommit(v.trim());
  };
  return (
    <input
      value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
      }}
      placeholder={label}
      aria-label={label}
      className={cn(fieldBase, className)}
    />
  );
}

function FilterSheet({
  children,
  onClose,
  resultCount,
}: {
  children: ReactNode;
  onClose: () => void;
  resultCount: number;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="theme-araguaney fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        aria-label="Cerrar filtros"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="filtros-titulo"
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl bg-background outline-none"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 id="filtros-titulo" className="text-lg font-bold text-foreground">
            Filtros
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="inline-flex size-10 items-center justify-center rounded-full hover:bg-[color:var(--sage)] dark:hover:bg-white/5"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
        <div className="border-t border-border px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-12 w-full rounded-xl bg-[color:var(--avila)] text-[15px] font-semibold text-white dark:bg-[color:var(--araguaney)] dark:text-[color:var(--avila)]"
          >
            Ver {resultCount} inmueble{resultCount === 1 ? "" : "s"}
          </button>
        </div>
      </div>
    </div>
  );
}

function money(n: number) {
  return formatUsd(n);
}

/** Chips de filtros activos, cada uno con lo que hay que limpiar al quitarlo. */
function activeChips(s: SearchState): { label: string; clear: Partial<SearchState> }[] {
  const out: { label: string; clear: Partial<SearchState> }[] = [];
  if (s.favoritos) out.push({ label: "Mis favoritos", clear: { favoritos: false } });
  if (s.q) out.push({ label: `"${s.q}"`, clear: { q: "" } });
  if (s.tipo !== "all") out.push({ label: PROPERTY_TYPE_PLURAL[s.tipo], clear: { tipo: "all" } });
  if (s.ciudad !== "all") out.push({ label: cityName(s.ciudad), clear: { ciudad: "all", sector: "" } });
  if (s.sector) out.push({ label: s.sector, clear: { sector: "" } });
  if (s.min != null || s.max != null) {
    const label =
      s.min != null && s.max != null
        ? `${money(s.min)} – ${money(s.max)}`
        : s.min != null
          ? `Desde ${money(s.min)}`
          : `Hasta ${money(s.max!)}`;
    out.push({ label, clear: { min: null, max: null } });
  }
  if (s.hab != null) out.push({ label: `${s.hab}+ hab.`, clear: { hab: null } });
  if (s.banos != null) out.push({ label: `${s.banos}+ baños`, clear: { banos: null } });
  if (s.amin != null || s.amax != null) {
    const label =
      s.amin != null && s.amax != null
        ? `${s.amin}–${s.amax} m²`
        : s.amin != null
          ? `Desde ${s.amin} m²`
          : `Hasta ${s.amax} m²`;
    out.push({ label, clear: { amin: null, amax: null } });
  }
  if (s.revisado) out.push({ label: "Revisado por Musas", clear: { revisado: false } });
  return out;
}
