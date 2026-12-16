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
 * Hero del home (Vino, prueba con fondo): la foto de día o de atardecer a todo
 * el ancho, con un velo vino; titular, buscador y filtros rápidos encima.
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

  const chip = (active: boolean) =>
    cn(
      "inline-flex h-9 items-center rounded-full px-4 text-sm font-medium backdrop-blur-sm transition-colors",
      active
        ? "bg-[#75152e] text-white ring-1 ring-[#f3e5c5]/40"
        : "bg-[#f3e5c5]/85 text-[#340e15] hover:bg-[#f3e5c5]",
    );

  return (
    <section className="relative isolate overflow-hidden bg-[#340e15]" aria-label="Inicio Musas">
      {/* Fondo a todo el ancho: día en tema claro, atardecer en oscuro. Solo se
          monta la imagen del tema activo, así el navegador no descarga las dos. */}
      <div className="absolute inset-0 -z-10" aria-hidden>
        {heroDark !== null ? (
          <Image
            key={heroDark ? "dusk" : "day"}
            src={heroDark ? "/home-hero.jpg" : "/home-hero-day.jpg"}
            alt=""
            fill
            loading="eager"
            fetchPriority="high"
            quality={75}
            sizes="100vw"
            className="object-cover object-[62%_40%] animate-in fade-in duration-700"
          />
        ) : null}
        {/* Velo vino para que el texto se lea: parejo en móvil, de izquierda a
            derecha en escritorio. */}
        <div className="absolute inset-0 bg-[rgba(52,14,21,0.68)] lg:bg-transparent lg:bg-[linear-gradient(90deg,rgba(52,14,21,0.85)_0%,rgba(52,14,21,0.68)_50%,rgba(52,14,21,0.25)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-background sm:h-28" />
      </div>
      <div className="mx-auto w-full max-w-[96rem] px-5 pt-10 pb-16 sm:px-8 sm:pt-14 sm:pb-20 lg:px-12 lg:pt-20 lg:pb-28 xl:px-16">
        <motion.div
          className="max-w-[40rem]"
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease }}
        >
          <h1 className="max-w-[15ch] text-[2.5rem] leading-[1.02] font-bold tracking-[-0.03em] text-[#f3e5c5] [text-shadow:0_2px_18px_rgba(52,14,21,0.45)] sm:text-[2.75rem] lg:text-[4.25rem]">
            Detrás de cada inmueble hay una mujer que responde por él.
          </h1>
          <p className="mt-4 max-w-[44ch] text-base leading-relaxed text-[#f3e5c5]/90 [text-shadow:0_1px_10px_rgba(52,14,21,0.5)] sm:mt-5 sm:text-lg">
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
            <label className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-xl bg-[#faf6ef] px-4 shadow-sm">
              <Search className="size-4 shrink-0 text-[#6e555a]" aria-hidden />
              <span className="sr-only">Buscar</span>
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Busca por zona, tipo o precio"
                className="w-full min-w-0 bg-transparent text-[15px] text-[#340e15] outline-none placeholder:text-[#6e555a]"
              />
            </label>
            <button
              type="submit"
              className="inline-flex h-12 shrink-0 items-center rounded-xl bg-[#75152e] px-5 text-[15px] font-semibold text-white shadow-sm ring-1 ring-[#f3e5c5]/30 hover:bg-[#5c1024] sm:px-7"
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
                  className={chip(op === value)}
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

      </div>
    </section>
  );
}
