"use client";

import { SignInHere } from "@/components/auth/sign-in-here";

import Image from "next/image";
import { useAuth } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  Camera,
  Check,
  FileCheck2,
  HeartHandshake,
  Plus,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { BackendGate } from "@/components/system/backend-gate";
import { AppChrome } from "@/components/system/app-chrome";
import {
  PREFERENTIAL_PACKAGES,
  isPreferentialActive,
  packageName,
  preferentialStatusLabel,
  type PreferentialPackageKey,
} from "@/lib/preferential-packages";
import { formatUsd } from "@/lib/money";
import { BACKEND_CONFIGURED } from "@/lib/backend";
import { cn } from "@/lib/utils";

const display = "font-[family-name:var(--font-bricolage)] font-bold";

/** Detalle visual de cada paquete (el nombre y precio vienen de preferential-packages). */
const PACKAGE_UI: Record<
  PreferentialPackageKey,
  {
    icon: typeof Camera;
    image: string;
    tagline: string;
    bullets: string[];
    featured?: boolean;
  }
> = {
  acompanamiento: {
    icon: HeartHandshake,
    image: "/hero-property.jpg",
    tagline: "Una Musa lleva tu compra o venta de principio a fin.",
    bullets: [
      "Coordina las visitas por ti",
      "Te respalda en la negociación",
      "Un solo contacto de principio a fin",
    ],
    featured: true,
  },
  fotos: {
    icon: Camera,
    image: "/penthouse-interior.png",
    tagline: "Fotos que hacen que te escriban.",
    bullets: [
      "Vamos al inmueble",
      "Editamos la selección",
      "Las subimos a tu ficha",
    ],
  },
  legal: {
    icon: FileCheck2,
    image: "/section-street.jpg",
    tagline: "Papeles claros antes de firmar.",
    bullets: [
      "Revisamos los documentos básicos",
      "Te dejamos el checklist de cierre",
      "Sabes qué falta antes de negociar",
    ],
  },
};

/** Acompañamiento primero: es el servicio insignia. */
const ORDER: PreferentialPackageKey[] = ["acompanamiento", "fotos", "legal"];

const STEPS = [
  {
    title: "Eliges",
    body: "Uno o varios servicios, y nos cuentas qué necesitas.",
  },
  {
    title: "Te escribimos",
    body: "Por WhatsApp, para cotizar y acordar fechas.",
  },
  {
    title: "Una Musa trabaja contigo",
    body: "Pagas fuera de la app, directo con Musas.",
  },
] as const;

const FAQ = [
  {
    q: "¿Qué es una Musa?",
    a: "Una agente certificada por el equipo de Musas. No es un directorio abierto: Musas asigna a quien te acompaña.",
  },
  {
    q: "¿Cuánto cuesta?",
    a: "Cada servicio tiene un precio desde. La cotización final depende de la zona y del inmueble, y te la damos por WhatsApp antes de empezar.",
  },
  {
    q: "¿Necesito tener un inmueble publicado?",
    a: "No. Si ya lo publicaste, puedes vincularlo a la solicitud para que vayamos más rápido.",
  },
] as const;

function initialPackageSelection(raw: string | null): PreferentialPackageKey[] {
  if (raw === "fotos" || raw === "legal" || raw === "acompanamiento")
    return [raw];
  return [];
}

function scrollToForm() {
  document
    .getElementById("solicitud")
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function PreferentialContent() {
  const { isSignedIn } = useAuth();
  const searchParams = useSearchParams();
  const listingFromUrl = searchParams.get("listingId") ?? "";
  const create = useMutation(api.preferential.create);
  const me = useQuery(
    api.users.me,
    BACKEND_CONFIGURED && isSignedIn ? {} : "skip",
  );
  const myListings = useQuery(
    api.listings.myListings,
    BACKEND_CONFIGURED && isSignedIn ? {} : "skip",
  );
  const myRequests = useQuery(
    api.preferential.myRequests,
    BACKEND_CONFIGURED && isSignedIn ? {} : "skip",
  );
  const [selected, setSelected] = useState<PreferentialPackageKey[]>(() =>
    initialPackageSelection(searchParams.get("paquete")),
  );
  const [notes, setNotes] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [listingId, setListingId] = useState<string>(listingFromUrl);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);

  const lockedListing = myListings?.find((l) => l._id === listingFromUrl);

  // Solo se envía un inmueble que sea de la persona (el de la URL o el elegido).
  const effectiveListingId = lockedListing
    ? lockedListing._id
    : myListings?.some((l) => l._id === listingId)
      ? listingId
      : "";

  // Rellenar el WhatsApp con el de la cuenta, si lo tiene y la persona no lo cambió.
  const savedPhone = me?.contactPhone?.trim() ?? "";
  const phoneValue = phoneTouched ? phone : phone || savedPhone;

  function toggle(key: PreferentialPackageKey) {
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }

  const missing: string[] = [];
  if (selected.length === 0) missing.push("Elige al menos un servicio");
  if (!phoneValue.trim()) missing.push("Deja tu WhatsApp");
  if (notes.trim().length < 10)
    missing.push("Cuéntanos un poco más (mínimo 10 caracteres)");

  const activeRequests = (myRequests ?? []).filter((r) =>
    isPreferentialActive(r.status),
  );
  const pastRequests = (myRequests ?? []).filter(
    (r) => !isPreferentialActive(r.status),
  );

  return (
    <>
      {/* Hero */}
      <section className="mx-auto w-full max-w-[96rem] px-3 pt-4 sm:px-6 lg:px-10">
        <div className="grid overflow-hidden rounded-3xl bg-[linear-gradient(135deg,#75152e_0%,#340e15_55%,#4a1420_100%)] text-[#f3e5c5] lg:grid-cols-[1.1fr_0.9fr] lg:rounded-[32px]">
          <div className="px-6 py-10 sm:px-10 lg:py-16 lg:pl-14">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
              <Sparkles className="size-3.5" aria-hidden />
              Preferencial
            </p>
            <h1
              className={cn(
                display,
                "mt-5 max-w-[14ch] text-[2.4rem] leading-[1.02] tracking-[-1px] lg:text-[3.6rem] lg:tracking-[-1.5px]",
              )}
            >
              Cuando publicar no basta.
            </h1>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-[#ead7cf]">
              Una Musa te acompaña en tu compra o venta. O pide solo lo que te
              falta: fotos profesionales o una revisión de papeles.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  if (!selected.includes("acompanamiento"))
                    toggle("acompanamiento");
                  scrollToForm();
                }}
                className="interactive-surface inline-flex h-12 items-center rounded-full bg-[#f3e5c5] px-6 text-sm font-semibold text-[#340e15] hover:bg-white"
              >
                Quiero una Musa
              </button>
              <a
                href="#servicios"
                className="interactive-surface inline-flex h-12 items-center rounded-full border border-[#f3e5c5]/40 px-6 text-sm font-semibold text-[#f3e5c5] hover:bg-white/10"
              >
                Ver servicios
              </a>
            </div>
          </div>
          <div className="relative hidden min-h-[320px] [mask-image:linear-gradient(90deg,transparent_0%,black_45%)] lg:block">
            <Image
              src="/section-interior.jpg"
              alt=""
              fill
              sizes="(max-width: 1280px) 45vw, 600px"
              className="object-cover"
                          />
            <div className="absolute inset-0 bg-[#340e15]/15" />
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        {lockedListing ? (
          <p className="mt-8 rounded-2xl border border-primary/25 bg-card px-4 py-3 text-sm text-foreground">
            Solicitud para tu inmueble{" "}
            <strong className="font-semibold">{lockedListing.title}</strong>
          </p>
        ) : null}

        {/* Servicios */}
        <section id="servicios" className="scroll-mt-24 pt-14 lg:pt-20">
          <h2
            className={cn(
              display,
              "text-[1.75rem] leading-tight tracking-[-0.8px] text-foreground lg:text-[34px]",
            )}
          >
            Elige cuánta ayuda quieres
          </h2>
          <p className="mt-2 text-muted-foreground">
            Puedes combinar servicios. Marca los que te interesan y te cotizamos
            todo junto.
          </p>
          <ul className="mt-7 grid gap-4 md:grid-cols-3">
            {ORDER.map((key) => {
              const pkg = PREFERENTIAL_PACKAGES.find((p) => p.key === key)!;
              const ui = PACKAGE_UI[key];
              const Icon = ui.icon;
              const on = selected.includes(key);
              return (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => toggle(key)}
                    aria-pressed={on}
                    className={cn(
                      "interactive-surface group relative flex h-full w-full flex-col overflow-hidden rounded-3xl border-2 text-left transition",
                      ui.featured
                        ? "border-transparent bg-[#f3e5c5] text-[#340e15] dark:bg-[#f3e5c5]"
                        : "border-border bg-card text-foreground hover:border-primary/40",
                      on &&
                        "border-primary ring-4 ring-primary/15 dark:border-[#f3e5c5]",
                    )}
                  >
                    <span className="relative block aspect-[16/10] w-full overflow-hidden bg-muted">
                      <Image
                        src={ui.image}
                        alt=""
                        fill
                        sizes="(max-width: 768px) 100vw, 380px"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                      <span className="absolute inset-0 bg-gradient-to-t from-[#340e15]/35 to-transparent" />
                    </span>
                    <span className="flex flex-1 flex-col px-6 pb-6">
                      {ui.featured ? (
                        <span className="absolute right-4 top-4 z-10 rounded-full bg-[#75152e] px-2.5 py-1 text-[11px] font-semibold text-[#f3e5c5]">
                          Recomendado
                        </span>
                      ) : null}
                      <span
                        className={cn(
                          "relative -mt-6 inline-flex size-12 items-center justify-center rounded-2xl ring-4",
                          ui.featured
                            ? "bg-[#75152e] text-[#f3e5c5] ring-[#f3e5c5]"
                            : "bg-secondary text-primary ring-card",
                        )}
                      >
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span
                        className={cn(
                          display,
                          "mt-4 text-xl tracking-[-0.4px]",
                        )}
                      >
                        {pkg.name}
                      </span>
                      <span
                        className={cn(
                          "mt-1 text-sm",
                          ui.featured
                            ? "text-[#4a2a30]"
                            : "text-muted-foreground",
                        )}
                      >
                        {ui.tagline}
                      </span>
                      <span className="mt-4 text-sm">
                        Desde{" "}
                        <strong className="text-lg font-bold">
                          {formatUsd(pkg.fromUsd)}
                        </strong>
                      </span>
                      <ul className="mt-4 flex-1 space-y-2">
                        {ui.bullets.map((b) => (
                          <li
                            key={b}
                            className="flex items-start gap-2 text-sm"
                          >
                            <Check
                              className={cn(
                                "mt-0.5 size-4 shrink-0",
                                ui.featured ? "text-[#75152e]" : "text-primary",
                              )}
                              aria-hidden
                            />
                            {b}
                          </li>
                        ))}
                      </ul>
                      <span
                        className={cn(
                          "mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold",
                          on
                            ? "bg-[#75152e] text-[#f3e5c5] dark:bg-[#75152e]"
                            : ui.featured
                              ? "border border-[#75152e]/30 text-[#75152e]"
                              : "border border-border text-foreground",
                        )}
                      >
                        {on ? (
                          <>
                            <Check className="size-4" aria-hidden /> En tu
                            solicitud
                          </>
                        ) : (
                          <>
                            <Plus className="size-4" aria-hidden /> Agregar
                          </>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Cómo funciona */}
        <section className="pt-16 lg:pt-20">
          <h2
            className={cn(
              display,
              "text-[1.75rem] leading-tight tracking-[-0.8px] text-foreground lg:text-[34px]",
            )}
          >
            Cómo funciona
          </h2>
          <ol className="mt-7 grid gap-4 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                className="rounded-3xl border border-border bg-card p-6"
              >
                <span className={cn(display, "text-3xl text-primary")}>
                  {i + 1}
                </span>
                <p className="mt-3 text-lg font-semibold text-foreground">
                  {s.title}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Solicitud */}
        <section id="solicitud" className="scroll-mt-24 pt-16 lg:pt-20">
          <div className="grid gap-8 rounded-3xl border border-border bg-card p-6 sm:p-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12 lg:p-10">
            <div>
              <h2
                className={cn(
                  display,
                  "text-[1.75rem] leading-tight tracking-[-0.8px] text-foreground",
                )}
              >
                Pide tu cotización
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Sin compromiso. Te escribimos por WhatsApp para cotizar y
                coordinar.
              </p>
              <p className="mt-6 text-xs font-semibold text-muted-foreground">
                Tu solicitud
              </p>
              {selected.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {selected.map((k) => (
                    <li key={k}>
                      <button
                        type="button"
                        onClick={() => toggle(k)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                        aria-label={`Quitar ${packageName(k)}`}
                      >
                        {packageName(k)} <span aria-hidden>×</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  Aún no eliges servicios.{" "}
                  <a
                    href="#servicios"
                    className="font-semibold text-primary hover:underline"
                  >
                    Elegir
                  </a>
                </p>
              )}
            </div>

            {!isSignedIn ? (
              <div className="flex flex-col items-start justify-center gap-4 rounded-2xl bg-secondary p-6">
                <p className="text-[15px] text-foreground">
                  Entra a tu cuenta para enviar la solicitud. Así puedes ver en
                  qué va.
                </p>
                <SignInHere>
                  <button
                    type="button"
                    className="interactive-surface inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
                  >
                    Entrar para pedir
                  </button>
                </SignInHere>
              </div>
            ) : (
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  setTried(true);
                  if (missing.length > 0) return;
                  setBusy(true);
                  void create({
                    packageKeys: selected,
                    notes,
                    contactPhone: phoneValue.trim(),
                    listingId: effectiveListingId
                      ? (effectiveListingId as Id<"listings">)
                      : undefined,
                  })
                    .then(() => {
                      toast.success(
                        "Solicitud enviada. Te escribimos por WhatsApp.",
                      );
                      setNotes("");
                      setSelected([]);
                      setTried(false);
                    })
                    .catch((err) =>
                      toast.error(
                        err instanceof Error
                          ? err.message
                          : "No se pudo enviar",
                      ),
                    )
                    .finally(() => setBusy(false));
                }}
              >
                {(myListings?.length ?? 0) > 0 && !lockedListing ? (
                  <label className="block space-y-1.5 text-sm">
                    <span className="font-medium text-foreground">
                      ¿Es para uno de tus inmuebles?{" "}
                      <span className="font-normal text-muted-foreground">
                        (opcional)
                      </span>
                    </span>
                    <select
                      value={listingId}
                      onChange={(e) => setListingId(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
                    >
                      <option value="">No, es otra cosa</option>
                      {myListings?.map((l) => (
                        <option key={l._id} value={l._id}>
                          {l.title}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
                <label className="block space-y-1.5 text-sm">
                  <span className="font-medium text-foreground">
                    Tu WhatsApp
                  </span>
                  <input
                    value={phoneValue}
                    onChange={(e) => {
                      setPhoneTouched(true);
                      setPhone(e.target.value);
                    }}
                    className={cn(
                      "w-full rounded-xl border bg-background px-4 py-3 text-foreground",
                      tried && !phoneValue.trim()
                        ? "border-destructive"
                        : "border-border",
                    )}
                    placeholder="+58 412 000 0000"
                    autoComplete="tel"
                    inputMode="tel"
                  />
                </label>
                <label className="block space-y-1.5 text-sm">
                  <span className="font-medium text-foreground">
                    ¿Qué necesitas?
                  </span>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={4}
                    className={cn(
                      "w-full rounded-xl border bg-background px-4 py-3 text-foreground",
                      tried && notes.trim().length < 10
                        ? "border-destructive"
                        : "border-border",
                    )}
                    placeholder="Ej. Quiero vender un apartamento en La Tahona y necesito fotos y ayuda con las visitas."
                  />
                </label>
                {tried && missing.length > 0 ? (
                  <ul
                    className="space-y-1 text-sm text-destructive"
                    role="alert"
                  >
                    {missing.map((m) => (
                      <li key={m}>• {m}</li>
                    ))}
                  </ul>
                ) : null}
                <button
                  type="submit"
                  disabled={busy}
                  className="interactive-surface inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-60 sm:w-auto"
                >
                  {busy ? "Enviando…" : "Enviar solicitud"}
                </button>
                <p className="text-xs text-muted-foreground">
                  La cotización y el pago se acuerdan por WhatsApp, fuera de la
                  app.
                </p>
              </form>
            )}
          </div>
        </section>

        {activeRequests.length + pastRequests.length > 0 ? (
          <section className="pt-14">
            <h2
              className={cn(
                display,
                "text-2xl tracking-[-0.5px] text-foreground",
              )}
            >
              Tus solicitudes
            </h2>
            <ul className="mt-4 space-y-3">
              {[...activeRequests, ...pastRequests].map((r) => (
                <li
                  key={r._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-4"
                >
                  <div>
                    <p className="font-semibold text-foreground">
                      {r.packageKeys.map(packageName).join(" + ")}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(r.createdAt).toLocaleDateString("es-VE", {
                        day: "numeric",
                        month: "long",
                      })}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-semibold",
                      isPreferentialActive(r.status)
                        ? "bg-secondary text-primary"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {preferentialStatusLabel(r.status)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Preguntas */}
        <section className="pb-24 pt-16 lg:pt-20">
          <h2
            className={cn(
              display,
              "text-[1.75rem] leading-tight tracking-[-0.8px] text-foreground lg:text-[34px]",
            )}
          >
            Preguntas frecuentes
          </h2>
          <div className="mt-6 divide-y divide-border rounded-3xl border border-border bg-card">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-foreground">
                  {f.q}
                  <Plus
                    className="size-4 shrink-0 text-primary transition-transform group-open:rotate-45"
                    aria-hidden
                  />
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {f.a}
                </p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

export function PreferentialPage() {
  return (
    <AppChrome>
      <main className="flex-1 bg-background">
        <BackendGate feature="Atención Preferencial">
          <PreferentialContent />
        </BackendGate>
      </main>
    </AppChrome>
  );
}
