"use client";

import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Home, MapPin, Search, SlidersHorizontal, Wallet } from "lucide-react";
import { CITIES, type CityId } from "@/data/cities";
import {
  budgetsForOperation,
  type OperationType,
  type PropertyType,
} from "@/data/listings";
import { PROPERTY_TYPES, PROPERTY_TYPE_PLURAL } from "@/lib/property-types";
import { cn } from "@/lib/utils";

/** true/false según la clase `dark` de <html>; null en el render del servidor. */
function subscribeHtmlClass(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
}

function useHtmlDarkClass(): boolean | null {
  return useSyncExternalStore<boolean | null>(
    subscribeHtmlClass,
    () => document.documentElement.classList.contains("dark"),
    () => null,
  );
}

export type HeroSearchValues = {
  mode: "comprar" | "alquilar" | "favoritos";
  cityId: CityId | "all";
  type: PropertyType | "all";
  budgetId: string;
  q: string;
  sector: string;
  verifiedOnly: boolean;
};

type HeroSearchProps = {
  values: HeroSearchValues;
  favoriteCount: number;
  onChange: (next: Partial<HeroSearchValues>) => void;
  onSearch: () => void;
};

const ease = [0.16, 1, 0.3, 1] as const;

const selectBase =
  "w-full appearance-none bg-transparent text-[15px] text-foreground outline-none";

const QUICK_TYPES = [
  ["apartamentos", "Apartamentos"],
  ["casas", "Casas"],
  ["locales", "Locales"],
] as const satisfies readonly (readonly [PropertyType, string])[];

/**
 * Hero del home (Araguaney): titular, buscador y filtros rápidos a la
 * izquierda; la foto en una columna redondeada a la derecha (solo escritorio).
 */
export function HeroSearch({
  values,
  favoriteCount,
  onChange,
  onSearch,
}: HeroSearchProps) {
  const reduce = useReducedMotion();
  const heroDark = useHtmlDarkClass();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const operation: OperationType =
    values.mode === "alquilar" ? "alquiler" : "venta";
  const budgetOptions = budgetsForOperation(operation);
  const activeFilters =
    (values.cityId !== "all" ? 1 : 0) +
    (values.type !== "all" ? 1 : 0) +
    (values.budgetId !== "any" ? 1 : 0);

  const chip = (active: boolean, yellow = false) =>
    cn(
      "inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition-colors",
      active
        ? yellow
          ? "bg-[color:var(--araguaney)] text-[color:var(--avila)]"
          : "bg-[color:var(--avila)] text-white dark:bg-[color:var(--araguaney)] dark:text-[color:var(--avila)]"
        : "bg-[color:var(--sage)] text-[color:var(--avila)] hover:bg-[#dbe6e0] dark:bg-white/10 dark:text-white dark:hover:bg-white/15",
    );

  return (
    <section className="bg-background" aria-label="Inicio Musas">
      <div className="mx-auto grid w-full max-w-[96rem] items-center gap-10 px-5 pt-8 pb-6 sm:px-8 sm:pt-12 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:px-12 lg:pt-16 lg:pb-12 xl:px-16">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease }}
        >
          <h1 className="max-w-[15ch] text-[2.5rem] leading-[1.02] sm:text-[2.75rem] font-bold tracking-[-0.03em] text-foreground lg:text-[4.25rem]">
            Detrás de cada inmueble hay una mujer que responde por él.
          </h1>
          <p className="mt-4 max-w-[44ch] text-base sm:mt-5 sm:text-lg leading-relaxed text-muted-foreground">
            Cada inmueble aparece una sola vez, con su precio real y con quien
            de verdad lo representa.
          </p>

          <div className="mt-6 flex gap-2 sm:mt-7">
            <label className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-xl bg-[#f2f5f3] px-4 dark:bg-white/10">
              <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="sr-only">Buscar</span>
              <input
                value={values.q}
                onChange={(e) => onChange({ q: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") onSearch();
                }}
                placeholder="Busca por zona, tipo o precio"
                className="w-full min-w-0 bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted-foreground"
              />
            </label>
            <button
              type="button"
              onClick={onSearch}
              className="inline-flex h-12 shrink-0 items-center rounded-xl bg-[color:var(--avila)] px-5 text-[15px] font-semibold text-white hover:bg-[#0c2b24] sm:px-7 dark:bg-[color:var(--araguaney)] dark:text-[color:var(--avila)]"
            >
              Buscar
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2" aria-label="Filtros rápidos">
            {(
              [
                ["comprar", "Comprar"],
                ["alquilar", "Alquilar"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                aria-pressed={values.mode === mode}
                onClick={() => onChange({ mode, budgetId: "any" })}
                className={chip(values.mode === mode, true)}
              >
                {label}
              </button>
            ))}
            {QUICK_TYPES.map(([type, label]) => (
              <button
                key={type}
                type="button"
                aria-pressed={values.type === type}
                onClick={() =>
                  onChange({ type: values.type === type ? "all" : type })
                }
                className={cn(chip(values.type === type), "hidden sm:inline-flex")}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              aria-expanded={filtersOpen}
              aria-controls="hero-filtros"
              onClick={() => setFiltersOpen((o) => !o)}
              className={chip(filtersOpen || activeFilters > 0)}
            >
              <SlidersHorizontal className="mr-1.5 size-3.5" aria-hidden />
              Más filtros{activeFilters > 0 ? ` (${activeFilters})` : ""}
            </button>
            {favoriteCount > 0 ? (
              <button
                type="button"
                aria-pressed={values.mode === "favoritos"}
                onClick={() => onChange({ mode: "favoritos" })}
                className={chip(values.mode === "favoritos")}
              >
                Mis favoritos ({favoriteCount})
              </button>
            ) : null}
          </div>

          {filtersOpen ? (
            <div
              id="hero-filtros"
              className="mt-4 grid gap-2 rounded-xl border border-border p-2 sm:grid-cols-3"
            >
              <label className="flex items-center gap-2 px-2 py-1.5">
                <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="sr-only">Ciudad</span>
                <select
                  value={values.cityId}
                  onChange={(e) =>
                    onChange({
                      cityId: e.target.value as CityId | "all",
                      sector: "",
                    })
                  }
                  className={selectBase}
                >
                  <option value="all">Todas las ciudades</option>
                  {CITIES.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 px-2 py-1.5">
                <Home className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="sr-only">Tipo de inmueble</span>
                <select
                  value={values.type}
                  onChange={(e) =>
                    onChange({ type: e.target.value as PropertyType | "all" })
                  }
                  className={selectBase}
                >
                  <option value="all">Todos los tipos</option>
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {PROPERTY_TYPE_PLURAL[t]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 px-2 py-1.5">
                <Wallet className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="sr-only">
                  {operation === "alquiler" ? "Renta por mes" : "Presupuesto"}
                </span>
                <select
                  value={values.budgetId}
                  onChange={(e) => onChange({ budgetId: e.target.value })}
                  className={selectBase}
                >
                  {budgetOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : null}
        </motion.div>

        {/* La foto del hero, en su columna. En móvil se oculta para que la
            primera tarjeta quede cerca. */}
        <div className="relative hidden h-[480px] overflow-hidden rounded-[28px] lg:block">
          {heroDark !== null ? (
            <Image
              key={heroDark ? "dusk" : "day"}
              src={heroDark ? "/home-hero.jpg" : "/home-hero-day.jpg"}
              alt="Casa con piscina y vista al Ávila"
              fill
              loading="eager"
              fetchPriority="high"
              quality={75}
              sizes="(min-width: 1024px) 45vw, 0px"
              className="object-cover object-[62%_40%]"
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
