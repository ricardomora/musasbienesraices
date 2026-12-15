"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Search, SlidersHorizontal } from "lucide-react";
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

type HeroSearchProps = {
  favoriteCount: number;
};

const ease = [0.16, 1, 0.3, 1] as const;

const QUICK_TYPES = [
  ["apartamentos", "Apartamentos"],
  ["casas", "Casas"],
  ["locales", "Locales"],
] as const;

/**
 * Hero del home (Araguaney): titular, buscador y filtros rápidos a la
 * izquierda; la foto en una columna redondeada a la derecha (solo escritorio).
 * Buscar lleva a /buscar con lo escrito y la operación elegida.
 */
export function HeroSearch({ favoriteCount }: HeroSearchProps) {
  const reduce = useReducedMotion();
  const heroDark = useHtmlDarkClass();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [op, setOp] = useState<"venta" | "alquiler">("venta");

  /** Arma la URL de /buscar con la operación elegida y lo escrito. */
  const buscarHref = (extra: Record<string, string> = {}) => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (op === "alquiler") p.set("op", "alquiler");
    for (const [k, v] of Object.entries(extra)) p.set(k, v);
    const qs = p.toString();
    return qs ? `/buscar?${qs}` : "/buscar";
  };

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

          <form
            role="search"
            className="mt-6 flex gap-2 sm:mt-7"
            onSubmit={(e) => {
              e.preventDefault();
              router.push(buscarHref());
            }}
          >
            <label className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-xl bg-[#f2f5f3] px-4 dark:bg-white/10">
              <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="sr-only">Buscar</span>
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Busca por zona, tipo o precio"
                className="w-full min-w-0 bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted-foreground"
              />
            </label>
            <button
              type="submit"
              className="inline-flex h-12 shrink-0 items-center rounded-xl bg-[color:var(--avila)] px-5 text-[15px] font-semibold text-white hover:bg-[#0c2b24] sm:px-7 dark:bg-[color:var(--araguaney)] dark:text-[color:var(--avila)]"
            >
              Buscar
            </button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            <div role="radiogroup" aria-label="Operación" className="contents">
              {(
                [
                  ["venta", "Comprar"],
                  ["alquiler", "Alquilar"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={op === value}
                  onClick={() => setOp(value)}
                  className={chip(op === value, true)}
                >
                  {label}
                </button>
              ))}
            </div>
            {QUICK_TYPES.map(([tipo, label]) => (
              <Link
                key={tipo}
                href={buscarHref({ tipo })}
                className={cn(chip(false), "hidden sm:inline-flex")}
              >
                {label}
              </Link>
            ))}
            <Link href={buscarHref()} className={chip(false)}>
              <SlidersHorizontal className="mr-1.5 size-3.5" aria-hidden />
              Más filtros
            </Link>
            {favoriteCount > 0 ? (
              <Link href="/buscar?favoritos=1" className={chip(false)}>
                Mis favoritos ({favoriteCount})
              </Link>
            ) : null}
          </div>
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
