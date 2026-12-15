"use client";

import Link from "next/link";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from "convex/react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { clerkAvatarSrc } from "@/lib/clerk-redirect";
import { cn } from "@/lib/utils";

const shell = "mx-auto w-full max-w-[96rem] px-5 sm:px-8 lg:px-12 xl:px-16";
/** Bloques con fondo (ayuda, asesor): un poco más anchos que el contenido. */
const cardShell = "mx-auto w-full max-w-[96rem] px-3 sm:px-6 lg:px-10";
/** Ritmo vertical: ~32px entre secciones en móvil, ~64px en escritorio. */
const rhythm = "py-4 lg:py-8";

const PATHS = [
  {
    title: "Hazlo tú",
    body: "Publica gratis y recibe los contactos directo.",
    cta: "Publicar mi inmueble",
    href: "/publicar",
    highlight: false,
  },
  {
    title: "Una Musa te acompaña",
    body: "Una asesora formada lleva tu compra o venta de principio a fin.",
    cta: "Quiero una Musa",
    href: "/preferencial?paquete=acompanamiento",
    highlight: true,
  },
  {
    title: "Solo un servicio",
    body: "Fotos desde USD 120, revisión legal desde USD 200.",
    cta: "Ver servicios",
    href: "/preferencial",
    highlight: false,
  },
] as const;

/** Secciones del home después de los inmuebles (diseño Araguaney). */
const TRUST = [
  { title: "Un inmueble, una ficha.", body: "Si ya está publicado, no se puede duplicar." },
  { title: "Precio con historial.", body: "Ves cada cambio de precio con su fecha." },
  { title: "Quien publica, representa.", body: "Exclusiva declarada o el propio dueño." },
] as const;

function WhyTrust() {
  return (
    <section className={cn("bg-background", rhythm)}>
      <div className={cn(shell, "grid items-start gap-5 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12")}>
        <h2 className="font-[family-name:var(--font-bricolage)] text-[1.75rem] leading-tight font-bold tracking-[-0.8px] text-foreground lg:text-[34px]">
          Por qué creerle a Musas
        </h2>
        <ul className="grid gap-4 sm:grid-cols-3 sm:gap-6">
          {TRUST.map(({ title, body }) => (
            <li key={title} className="flex gap-3 sm:flex-col sm:gap-2">
              <span
                className="mt-1.5 block size-3 shrink-0 rounded-full bg-[#75152e] dark:bg-[#f3e5c5] sm:mt-0"
                aria-hidden
              />
              <p className="text-[15px] leading-[1.5] text-[#6e555a] dark:text-muted-foreground sm:flex sm:flex-col sm:gap-2">
                <strong className="text-[17px] font-bold text-foreground">{title}</strong>{" "}
                {body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function HomeSections() {
  return (
    <>
      <HelpPaths />
      <QuietBoundary>
        <MeetTheMusas />
      </QuietBoundary>
      <WhyTrust />
      <ForAdvisors />
    </>
  );
}

/**
 * Si la consulta de Musas falla (p. ej. la base aún no tiene la función
 * desplegada), se oculta la sección en vez de romper todo el home.
 */
class QuietBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function HelpPaths() {
  return (
    <section id="ayuda" className={cn("scroll-mt-24 bg-background", rhythm)}>
      <div className={cardShell}>
        <div className="grid items-start gap-6 rounded-3xl bg-[linear-gradient(135deg,#75152e_0%,#340e15_42%,#340e15_62%,#75152e_100%)] px-5 py-7 text-white sm:p-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12 lg:rounded-[32px] lg:p-12">
          <h2 className="font-[family-name:var(--font-bricolage)] text-[1.9rem] leading-[1.05] font-bold tracking-[-0.75px] lg:text-[40px] lg:tracking-[-1px]">
            ¿Cuánta ayuda quieres para vender o comprar?
          </h2>
          <ul className="grid gap-3 sm:grid-cols-3 sm:gap-[14px]">
            {PATHS.map((p) => (
              <li key={p.title}>
                <Link
                  href={p.href}
                  aria-label={`${p.title}: ${p.cta}`}
                  className={cn(
                    "flex h-full flex-col gap-1.5 rounded-[18px] p-5 transition-colors focus-visible:outline-white",
                    p.highlight
                      ? "bg-[#f3e5c5] text-[#340e15]"
                      : "bg-white/[0.08] text-white hover:bg-white/[0.13]",
                  )}
                >
                  <span className={cn("text-lg", p.highlight ? "font-bold" : "font-semibold")}>
                    {p.title}
                  </span>
                  <span
                    className={cn(
                      "text-sm leading-[1.45]",
                      p.highlight ? "text-[#340e15]" : "text-[#ead7cf]",
                    )}
                  >
                    {p.body}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function MeetTheMusas() {
  // Suscripción en vivo: los cambios hechos en /admin aparecen sin recargar.
  const agents = useQuery(api.profiles.listFeaturedAgents, {});
  const trackRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const count = agents?.length ?? 0;
  /** Más de 4 personas: carrusel (como Destacados); 4 o menos: cuadrícula. */
  const carousel = count > 4;

  const updateEdges = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    if (!carousel) return;
    updateEdges();
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, [carousel, count, updateEdges]);

  const scrollByCard = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector("li");
    const step = card ? card.getBoundingClientRect().width + 20 : el.clientWidth;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * step, behavior: reduce ? "auto" : "smooth" });
  };

  if (!agents || agents.length === 0) return null;
  const arrow =
    "inline-flex size-10 items-center justify-center rounded-full border border-border text-foreground hover:bg-[color:var(--sage)] disabled:opacity-35 dark:hover:bg-white/5";
  return (
    <section id="musas" aria-labelledby="musas-titulo" className={cn("scroll-mt-24 bg-background", rhythm)}>
      <div className={shell}>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2
              id="musas-titulo"
              className="font-[family-name:var(--font-bricolage)] text-[1.75rem] leading-tight font-bold tracking-[-0.8px] text-foreground lg:text-[34px]"
            >
              Conoce a las Musas
            </h2>
            <p className="mt-2 max-w-[52ch] text-[15px] text-muted-foreground">
              Asesoras y agentes calificados y con experiencia, validados por el equipo de Musas.
            </p>
          </div>
          {carousel ? (
            <div className="hidden shrink-0 gap-2 md:flex">
              <button
                type="button"
                onClick={() => scrollByCard(-1)}
                disabled={edges.start}
                aria-label="Musas anteriores"
                aria-controls="musas-lista"
                className={arrow}
              >
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                disabled={edges.end}
                aria-label="Musas siguientes"
                aria-controls="musas-lista"
                className={arrow}
              >
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </div>
          ) : null}
        </div>
        <ul
          id="musas-lista"
          ref={trackRef}
          onScroll={carousel ? updateEdges : undefined}
          aria-label="Asesoras y agentes de Musas"
          className={cn(
            "no-scrollbar -mx-5 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 sm:gap-5",
            carousel
              ? "sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:-mx-12 lg:scroll-px-12 lg:px-12 xl:-mx-16 xl:scroll-px-16 xl:px-16"
              : "sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4",
          )}
        >
          {agents.map((a) => (
            <li
              key={a.username}
              className={cn(
                "w-[132px] shrink-0 snap-start",
                carousel ? "sm:w-[calc((100%-2*1.25rem)/3)] lg:w-[calc((100%-3*1.25rem)/4)]" : "sm:w-auto",
              )}
            >
              <Link href={`/${a.username}`} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[18px] bg-[#f7efe1] dark:bg-card">
                  {a.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={clerkAvatarSrc(a.avatarUrl, 512)}
                      alt=""
                      className="size-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                    />
                  ) : (
                    <span className="flex size-full items-center justify-center font-[family-name:var(--font-bricolage)] text-5xl font-bold text-[#75152e] dark:text-white">
                      {a.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </div>
                <p className="mt-2.5 truncate font-semibold text-foreground">{a.name}</p>
                <p className="truncate text-sm text-muted-foreground">@{a.username}</p>
                <p className="mt-1 text-xs font-medium text-foreground">
                  {a.isMusa ? (
                    <span className="text-[#75152e] dark:text-[#f3e5c5]">✦ Musa</span>
                  ) : a.verified ? (
                    "Agente verificado"
                  ) : (
                    "Asesor"
                  )}
                  {a.listingCount > 0 ? (
                    <span className="text-muted-foreground">
                      {" · "}
                      {a.listingCount} inmueble{a.listingCount === 1 ? "" : "s"}
                    </span>
                  ) : null}
                </p>
                {a.zone ? (
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{a.zone}</p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ForAdvisors() {
  return (
    <section id="agentes" className="scroll-mt-24 bg-background pt-4 pb-6 lg:pt-8 lg:pb-10">
      <div className={cardShell}>
        <div className="grid items-center gap-6 rounded-3xl bg-[#f7efe1] px-5 py-6 sm:p-8 lg:grid-cols-2 lg:gap-10 lg:rounded-[32px] lg:px-12 lg:py-10 dark:bg-card">
          <div>
            <h2 className="font-[family-name:var(--font-bricolage)] text-[1.75rem] leading-tight font-bold tracking-[-0.8px] text-foreground lg:text-[34px]">
              ¿Eres asesor?
            </h2>
            <p className="mt-2 max-w-[48ch] text-[15px] leading-[1.5] text-[#6e555a] dark:text-muted-foreground">
              Tu página pública, el sello de agente verificado, tus datos en
              cada tarjeta y formación para llegar a ser Musa.
            </p>
            <Link
              href="/suscripciones"
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-[#75152e] px-6 text-sm font-semibold text-white hover:bg-[#4f0d1e] dark:bg-[#f3e5c5] dark:text-[#340e15]"
            >
              Conoce los beneficios
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          {/* Vista previa de cómo se ve la página de un asesor. */}
          <div aria-hidden className="hidden rounded-2xl bg-white p-5 shadow-[0_12px_30px_-18px_rgba(18,59,50,0.45)] sm:block dark:bg-background">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-[#75152e] text-lg font-semibold text-white">
                A
              </span>
              <div>
                <p className="font-semibold text-foreground">Tu nombre</p>
                <p className="text-sm text-muted-foreground">@tuusuario · Agente verificado</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                ["12", "Publicados"],
                ["3", "Exclusivas"],
                ["5", "Vendidos"],
              ].map(([n, label]) => (
                <div key={label} className="rounded-xl bg-[#f7efe1] py-2 dark:bg-card">
                  <p className="text-lg font-bold text-foreground">{n}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">musasre.com/tuusuario</p>
          </div>
        </div>
      </div>
    </section>
  );
}
