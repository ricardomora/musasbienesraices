"use client";

import Link from "next/link";
import { Component, type ReactNode } from "react";
import { useQuery } from "convex/react";
import {
  ArrowRight,
  BadgeCheck,
  History,
  Sparkles,
  UserRoundCheck,
} from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { clerkAvatarSrc } from "@/lib/clerk-redirect";
import { cn } from "@/lib/utils";

const shell = "mx-auto w-full max-w-[96rem] px-5 sm:px-8 lg:px-12 xl:px-16";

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
  {
    icon: BadgeCheck,
    title: "Un inmueble, una ficha",
    body: "Si alguien intenta publicar el mismo inmueble otra vez, lo bloqueamos. No vas a ver el mismo apartamento cinco veces.",
  },
  {
    icon: History,
    title: "Precio con historial",
    body: "Cada cambio de precio queda en la ficha, con su fecha. Sabes si bajó y cuánto.",
  },
  {
    icon: UserRoundCheck,
    title: "Quien publica, representa",
    body: "Cada ficha dice si la publica el propietario o una asesora con la exclusiva, y lleva a su perfil.",
  },
] as const;

function WhyTrust() {
  return (
    <section className="border-t border-border bg-background py-14 sm:py-20">
      <div className={shell}>
        <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Por qué creerle a Musas
        </h2>
        <ul className="mt-8 grid gap-8 sm:mt-10 md:grid-cols-3">
          {TRUST.map(({ icon: Icon, title, body }) => (
            <li key={title}>
              <Icon
                className="size-7 text-[color:var(--avila)] dark:text-[color:var(--araguaney)]"
                aria-hidden
              />
              <h3 className="mt-3 text-lg font-semibold text-foreground">{title}</h3>
              <p className="mt-1.5 max-w-[40ch] text-base leading-relaxed text-muted-foreground">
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
    <section
      id="ayuda"
      className="scroll-mt-24 bg-[color:var(--avila)] py-14 text-white sm:py-20"
    >
      <div className={shell}>
        <h2 className="max-w-[22ch] text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
          ¿Cuánta ayuda quieres para vender o comprar?
        </h2>
        <ul className="mt-8 grid gap-4 sm:mt-10 md:grid-cols-3">
          {PATHS.map((p) => (
            <li key={p.title}>
              <Link
                href={p.href}
                className={cn(
                  "group flex h-full flex-col rounded-2xl p-6 transition-colors focus-visible:outline-white",
                  p.highlight
                    ? "bg-[color:var(--araguaney)] text-[color:var(--avila)]"
                    : "bg-white/8 text-white ring-1 ring-white/15 hover:bg-white/12",
                )}
              >
                <span className="text-xl font-semibold">{p.title}</span>
                <span
                  className={cn(
                    "mt-2 flex-1 text-base leading-relaxed",
                    p.highlight ? "text-[color:var(--avila)]" : "text-white/85",
                  )}
                >
                  {p.body}
                </span>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold">
                  {p.cta}
                  <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                    aria-hidden
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function MeetTheMusas() {
  const musas = useQuery(api.profiles.listMusas, {});
  if (!musas || musas.length === 0) return null;
  return (
    <section id="musas" className="scroll-mt-24 bg-background py-14 sm:py-20">
      <div className={shell}>
        <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Conoce a las Musas
        </h2>
        <p className="mt-3 max-w-[52ch] text-base text-muted-foreground">
          Asesoras formadas y certificadas por el equipo Musas. Cada una tiene
          su página con sus inmuebles y su formación.
        </p>
        <ul className="-mx-5 mt-8 flex snap-x gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0">
          {musas.map((m) => (
            <li key={m.username} className="w-56 shrink-0 snap-start">
              <Link
                href={`/${m.username}`}
                className="flex h-full flex-col items-center rounded-2xl bg-[color:var(--sage)] px-4 py-6 text-center hover:ring-2 hover:ring-[color:var(--avila)]/20 dark:bg-card"
              >
                {m.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={clerkAvatarSrc(m.avatarUrl, 192)}
                    alt=""
                    className="size-24 rounded-full object-cover ring-4 ring-white dark:ring-[color:var(--avila)]"
                  />
                ) : (
                  <span className="inline-flex size-24 items-center justify-center rounded-full bg-[color:var(--avila)] text-3xl font-semibold text-white">
                    {m.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="mt-4 font-semibold text-foreground">{m.name}</span>
                <span className="mt-0.5 inline-flex items-center gap-1 text-sm text-muted-foreground">
                  @{m.username}
                  <Sparkles className="size-3.5 text-[color:var(--realtor-amber)]" aria-label="Musa" />
                </span>
                {m.zone ? (
                  <span className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                    {m.zone}
                  </span>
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
    <section id="agentes" className="scroll-mt-24 bg-background pb-14 sm:pb-20">
      <div className={shell}>
        <div className="flex flex-col items-start gap-5 rounded-2xl bg-[color:var(--sage)] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-10 dark:bg-card">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              ¿Eres asesor?
            </h2>
            <p className="mt-2 max-w-[52ch] text-base text-muted-foreground">
              Tu página pública, el sello de agente verificado, tus datos en
              cada tarjeta y formación para llegar a ser Musa.
            </p>
          </div>
          <Link
            href="/suscripciones"
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[color:var(--avila)] px-6 text-sm font-semibold text-white hover:bg-[#0c2b24] dark:bg-[color:var(--araguaney)] dark:text-[color:var(--avila)]"
          >
            Conoce los beneficios
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
