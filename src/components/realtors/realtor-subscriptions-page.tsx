"use client";

import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import {
  BadgeCheck,
  Check,
  Copy,
  MessageSquareText,
  Rocket,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../convex/_generated/api";
import { AppChrome } from "@/components/system/app-chrome";
import { BackendGate } from "@/components/system/backend-gate";
import { BACKEND_CONFIGURED } from "@/lib/backend";
import { formatUsd } from "@/lib/money";
import {
  REALTOR_ANNUAL_DISCOUNT,
  REALTOR_ANNUAL_PRICE,
  REALTOR_MONTHLY_PRICE,
  REALTOR_PAGO_MOVIL,
  REALTOR_PLAN_BENEFITS,
  isRealtorPlanPeriodActive,
  realtorBillingLabel,
  realtorPeriodEndsLabel,
  realtorPlanName,
  realtorStatusLabel,
  type RealtorBillingPeriod,
} from "@/lib/realtor-plans";
import { cn } from "@/lib/utils";

const RETURN_TO = "/suscripciones";
const signInHref = `/sign-in?redirect_url=${encodeURIComponent(RETURN_TO)}`;
const signUpHref = `/sign-up?redirect_url=${encodeURIComponent(RETURN_TO)}`;

const display = "font-[family-name:var(--font-bricolage)] font-bold";
const h2 = cn(
  display,
  "text-[1.75rem] leading-tight tracking-[-0.8px] text-foreground lg:text-[34px]",
);

const ANNUAL_SAVINGS = REALTOR_MONTHLY_PRICE * 12 - REALTOR_ANNUAL_PRICE;

const HIGHLIGHTS = [
  {
    icon: BadgeCheck,
    title: "Insignia de agente verificado",
    body: "Aparece en tus fichas y en tu perfil, después de que Musas te revise.",
  },
  {
    icon: Rocket,
    title: "Publicas al instante",
    body: "Tus anuncios salen de inmediato, sin cola de aprobación.",
  },
  {
    icon: UserRound,
    title: "Tu página de agente",
    body: "Un perfil con tus inmuebles para compartir en tu bio de Instagram.",
  },
  {
    icon: MessageSquareText,
    title: "Consultas en un solo lugar",
    body: "Preguntas y contactos de compradores e inquilinos, ordenados.",
  },
] as const;

const STEPS = [
  {
    title: "Paga por pago móvil",
    body: "Con los datos de Musas que ves abajo.",
  },
  {
    title: "Envía la referencia",
    body: "Junto con tu WhatsApp, en un solo formulario.",
  },
  {
    title: "Musas confirma",
    body: "Activa tu plan y te avisa en notificaciones.",
  },
] as const;

/** Paso de la solicitud abierta: 0 pago, 1 referencia enviada, 2 confirmación. */
function requestStep(status: string, hasReference: boolean): number {
  if (status === "payment_approved") return 2;
  if (status === "payment_submitted" || hasReference) return 1;
  return 0;
}

function CopyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate font-medium text-foreground">{value}</p>
      </div>
      <button
        type="button"
        onClick={() =>
          void navigator.clipboard.writeText(value).then(
            () => toast.success(`${label} copiado`),
            () => toast.error("No se pudo copiar"),
          )
        }
        className="interactive-surface inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-accent hover:text-foreground"
        aria-label={`Copiar ${label}`}
      >
        <Copy className="size-4" aria-hidden />
      </button>
    </div>
  );
}

function PaymentCard({
  period,
}: {
  period: RealtorBillingPeriod | string | undefined;
}) {
  const annual = period === "annual";
  return (
    <div className="rounded-2xl bg-secondary p-5">
      <p className="text-sm font-semibold text-foreground">
        Datos para el pago móvil
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Monto:{" "}
        <strong className="text-foreground">
          {formatUsd(annual ? REALTOR_ANNUAL_PRICE : REALTOR_MONTHLY_PRICE)}
        </strong>{" "}
        {annual ? "por un año" : "por un mes"}
      </p>
      <div className="mt-3 divide-y divide-border">
        <CopyField label="Teléfono" value={REALTOR_PAGO_MOVIL.phone} />
        <CopyField label="RIF" value={REALTOR_PAGO_MOVIL.rif} />
        <div className="py-2.5">
          <p className="text-xs text-muted-foreground">Banco</p>
          <p className="font-medium text-foreground">
            {REALTOR_PAGO_MOVIL.bank}
          </p>
        </div>
        <div className="py-2.5">
          <p className="text-xs text-muted-foreground">A nombre de</p>
          <p className="font-medium text-foreground">
            {REALTOR_PAGO_MOVIL.company}
          </p>
        </div>
      </div>
    </div>
  );
}

function RealtorSubscriptionsContent() {
  const { isSignedIn } = useAuth();
  const me = useQuery(
    api.users.me,
    BACKEND_CONFIGURED && isSignedIn ? {} : "skip",
  );
  const create = useMutation(api.realtors.createRequest);
  const myRequests = useQuery(
    api.realtors.myRequests,
    BACKEND_CONFIGURED && isSignedIn ? {} : "skip",
  );
  const planSummary = useQuery(
    api.realtors.myPlanSummary,
    BACKEND_CONFIGURED && isSignedIn ? {} : "skip",
  );
  const [billingPeriod, setBillingPeriod] =
    useState<RealtorBillingPeriod>("monthly");
  const [notes, setNotes] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [paymentReference, setPaymentReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);

  // Valores sugeridos desde la cuenta hasta que la persona los edite.
  const phoneValue = phone ?? me?.contactPhone ?? "";
  const notesValue =
    notes ??
    (me?.name
      ? `Agente: ${me.name}${me.cityId ? ` · Ciudad: ${me.cityId}` : ""}`
      : "");

  const openRequest = planSummary?.openRequest ?? null;
  const activePlan = planSummary?.activePlan ?? null;
  const expiredPlan = planSummary?.expiredPlan ?? null;
  const canCreateRequest = planSummary?.canCreateRequest === true;
  const approvedActive =
    activePlan &&
    isRealtorPlanPeriodActive(activePlan.status, activePlan.periodEndsAt);

  const missing: string[] = [];
  if (!phoneValue.trim()) missing.push("Deja tu WhatsApp");
  if (notesValue.trim().length < 10)
    missing.push("Cuéntanos quién eres (mínimo 10 caracteres)");
  if (paymentReference.trim().length < 4)
    missing.push("Escribe la referencia del pago móvil");

  const price =
    billingPeriod === "annual" ? REALTOR_ANNUAL_PRICE : REALTOR_MONTHLY_PRICE;

  return (
    <>
      {/* Hero */}
      <section className="mx-auto w-full max-w-[96rem] px-3 pt-4 sm:px-6 lg:px-10">
        <div className="grid overflow-hidden rounded-3xl bg-[linear-gradient(135deg,#75152e_0%,#340e15_55%,#4a1420_100%)] text-[#f3e5c5] lg:grid-cols-[1.1fr_0.9fr] lg:rounded-[32px]">
          <div className="px-6 py-10 sm:px-10 lg:py-16 lg:pl-14">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
              <BadgeCheck className="size-3.5" aria-hidden />
              Plan Agente
            </p>
            <h1
              className={cn(
                display,
                "mt-5 max-w-[16ch] text-[2.4rem] leading-[1.02] tracking-[-1px] lg:text-[3.6rem] lg:tracking-[-1.5px]",
              )}
            >
              Haz crecer tu negocio inmobiliario.
            </h1>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-[#ead7cf]">
              Publica sin esperas, muestra tu insignia de agente verificado y
              recibe a compradores e inquilinos en un solo lugar.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <a
                href="#activar"
                className="interactive-surface inline-flex h-12 items-center rounded-full bg-[#f3e5c5] px-6 text-sm font-semibold text-[#340e15] hover:bg-white"
              >
                Activar mi plan
              </a>
              <p className="text-sm text-[#ead7cf]">
                Desde{" "}
                <strong className="text-lg text-[#f3e5c5]">
                  {formatUsd(REALTOR_MONTHLY_PRICE)}
                </strong>{" "}
                al mes
              </p>
            </div>
          </div>
          <div className="relative hidden min-h-[320px] [mask-image:linear-gradient(90deg,transparent_0%,black_45%)] lg:block">
            <Image
              src="/villa-day.png"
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
        {approvedActive ? (
          <aside className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-600/30 bg-emerald-600/10 px-5 py-4 text-sm text-foreground">
            <Check
              className="size-5 text-emerald-700 dark:text-emerald-300"
              aria-hidden
            />
            <span className="flex-1">
              <strong>Tu Plan Agente está activo</strong>
              {me?.realtorVerified
                ? " y ya tienes la insignia de agente verificado"
                : ""}
              {realtorPeriodEndsLabel(activePlan?.periodEndsAt)
                ? `. Vence el ${realtorPeriodEndsLabel(activePlan?.periodEndsAt)}.`
                : "."}
            </span>
            <Link
              href="/dashboard/cuenta#plan-agente"
              className="font-semibold text-primary hover:underline"
            >
              Ver en mi cuenta
            </Link>
          </aside>
        ) : expiredPlan ? (
          <aside className="mt-8 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-5 py-4 text-sm text-foreground">
            <strong>Tu plan venció</strong>
            {realtorPeriodEndsLabel(expiredPlan.periodEndsAt)
              ? ` el ${realtorPeriodEndsLabel(expiredPlan.periodEndsAt)}`
              : ""}
            . Renuévalo abajo para recuperar tu insignia y publicar sin esperas.
          </aside>
        ) : me?.accountKind === "realtor" && !openRequest ? (
          <aside className="mt-8 rounded-2xl border border-border bg-card px-5 py-4 text-sm text-muted-foreground">
            Tu perfil es de agente, pero tu{" "}
            <span className="font-semibold text-foreground">
              Plan Agente todavía no está activo
            </span>
            . Actívalo abajo.
          </aside>
        ) : null}

        {/* Lo que ganas */}
        <section className="pt-14 lg:pt-20">
          <h2 className={h2}>Lo que ganas como agente Musas</h2>
          <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, body }) => (
              <li
                key={title}
                className="rounded-3xl border border-border bg-card p-6"
              >
                <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-secondary text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <p className="mt-4 text-lg leading-snug font-semibold text-foreground">
                  {title}
                </p>
                <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Precio */}
        <section id="plan" className="scroll-mt-24 pt-16 lg:pt-20">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-14">
            <div>
              <h2 className={h2}>Un solo plan, todo incluido</h2>
              <p className="mt-2 text-muted-foreground">
                Paga mes a mes o ahorra{" "}
                {Math.round(REALTOR_ANNUAL_DISCOUNT * 100)}% pagando el año.
              </p>
              <div
                role="radiogroup"
                aria-label="Forma de pago"
                className="mt-6 inline-flex rounded-full border border-border bg-card p-1"
              >
                {(["monthly", "annual"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    role="radio"
                    aria-checked={billingPeriod === p}
                    onClick={() => setBillingPeriod(p)}
                    className={cn(
                      "interactive-surface inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-semibold transition",
                      billingPeriod === p
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {p === "monthly" ? "Mensual" : "Anual"}
                    {p === "annual" ? (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px]",
                          billingPeriod === p
                            ? "bg-white/20"
                            : "bg-secondary text-primary",
                        )}
                      >
                        −{Math.round(REALTOR_ANNUAL_DISCOUNT * 100)}%
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-[#f3e5c5] p-7 text-[#340e15] sm:p-8">
              <p className="text-sm font-semibold">Plan Agente Musas</p>
              <p className="mt-3 flex items-baseline gap-2">
                <span
                  className={cn(
                    display,
                    "text-[3rem] leading-none tracking-[-1.5px]",
                  )}
                >
                  {formatUsd(price)}
                </span>
                <span className="text-base text-[#4a2a30]">
                  {billingPeriod === "annual" ? "/año" : "/mes"}
                </span>
              </p>
              <p className="mt-2 text-sm text-[#4a2a30]">
                {billingPeriod === "annual"
                  ? `Ahorras ${formatUsd(ANNUAL_SAVINGS)} frente a pagar mes a mes.`
                  : `O ${formatUsd(REALTOR_ANNUAL_PRICE)} al año pagando anual.`}
              </p>
              <ul className="mt-6 space-y-2.5">
                {REALTOR_PLAN_BENEFITS.map((line) => (
                  <li
                    key={line}
                    className="flex items-start gap-2.5 text-[15px]"
                  >
                    <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-[#75152e] text-[#f3e5c5]">
                      <Check className="size-3 stroke-[3]" aria-hidden />
                    </span>
                    {line}
                  </li>
                ))}
              </ul>
              <a
                href="#activar"
                className="interactive-surface mt-7 inline-flex h-12 w-full items-center justify-center rounded-full bg-[#75152e] text-sm font-semibold text-[#f3e5c5] hover:bg-[#5e1025]"
              >
                Activar con pago móvil
              </a>
            </div>
          </div>
        </section>

        {/* Activación */}
        <section id="activar" className="scroll-mt-24 pt-16 lg:pt-20">
          <h2 className={h2}>Cómo se activa</h2>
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

          <div className="mt-6">
            {!isSignedIn ? (
              <div className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                <div>
                  <p className="text-lg font-semibold text-foreground">
                    Empieza como agente Musas
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Crea tu cuenta o entra. Te traemos de vuelta aquí para
                    terminar.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href={signUpHref}
                    className="interactive-surface inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
                  >
                    Crear mi cuenta
                  </Link>
                  <Link
                    href={signInHref}
                    className="interactive-surface inline-flex h-11 items-center rounded-full border border-border px-6 text-sm font-semibold text-foreground hover:bg-accent"
                  >
                    Ya tengo cuenta
                  </Link>
                </div>
              </div>
            ) : canCreateRequest ? (
              <form
                className="grid gap-6 rounded-3xl border border-border bg-card p-6 sm:p-8 lg:grid-cols-2 lg:gap-10"
                onSubmit={(e) => {
                  e.preventDefault();
                  setTried(true);
                  if (missing.length > 0) return;
                  setBusy(true);
                  void create({
                    planKey: "plan1",
                    billingPeriod,
                    notes: notesValue,
                    contactPhone: phoneValue.trim(),
                    paymentReference: paymentReference.trim(),
                  })
                    .then(() => {
                      toast.success(
                        "Listo. Musas confirmará tu pago y te avisará.",
                      );
                      setPaymentReference("");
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
                <PaymentCard period={billingPeriod} />
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Plan elegido:{" "}
                    <strong className="text-foreground">
                      {realtorBillingLabel(billingPeriod)}
                    </strong>
                    {me?.email ? (
                      <>
                        {" "}
                        · cuenta{" "}
                        <span className="text-foreground">
                          {me.name || me.email}
                        </span>
                      </>
                    ) : null}
                  </p>
                  <label className="block space-y-1.5 text-sm">
                    <span className="font-medium text-foreground">
                      Referencia del pago móvil
                    </span>
                    <input
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      inputMode="numeric"
                      className={cn(
                        "w-full rounded-xl border bg-background px-4 py-3 text-foreground",
                        tried && paymentReference.trim().length < 4
                          ? "border-destructive"
                          : "border-border",
                      )}
                      placeholder="Ej. 123456789"
                    />
                  </label>
                  <label className="block space-y-1.5 text-sm">
                    <span className="font-medium text-foreground">
                      Tu WhatsApp
                    </span>
                    <input
                      value={phoneValue}
                      onChange={(e) => setPhone(e.target.value)}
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
                      Sobre ti
                    </span>
                    <textarea
                      value={notesValue}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                      className={cn(
                        "w-full rounded-xl border bg-background px-4 py-3 text-foreground",
                        tried && notesValue.trim().length < 10
                          ? "border-destructive"
                          : "border-border",
                      )}
                      placeholder="Ciudad, nombre comercial, años de experiencia…"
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
                    className="interactive-surface inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                  >
                    {busy ? "Enviando…" : "Enviar referencia y activar"}
                  </button>
                </div>
              </form>
            ) : openRequest ? (
              <OpenRequestCard
                status={openRequest.status}
                planKey={openRequest.planKey}
                billingPeriod={openRequest.billingPeriod}
                paymentReference={openRequest.paymentReference}
              />
            ) : null}
          </div>
        </section>

        {(myRequests?.length ?? 0) > 0 ? (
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
              {myRequests?.map((r) => (
                <li
                  key={r._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-4 text-sm"
                >
                  <div>
                    <p className="font-semibold text-foreground">
                      {realtorPlanName(r.planKey)} ·{" "}
                      {realtorBillingLabel(r.billingPeriod)}
                    </p>
                    {r.paymentReference ? (
                      <p className="text-xs text-muted-foreground">
                        Ref. {r.paymentReference}
                      </p>
                    ) : null}
                  </div>
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
                    {realtorStatusLabel(r.status)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="pb-24" />
      </div>
    </>
  );
}

function OpenRequestCard({
  status,
  planKey,
  billingPeriod,
  paymentReference,
}: {
  status: string;
  planKey: string;
  billingPeriod?: string;
  paymentReference?: string;
}) {
  const step = requestStep(status, !!paymentReference);
  const labels = ["Pago", "Referencia enviada", "Confirmación de Musas"];
  return (
    <div className="grid gap-6 rounded-3xl border border-border bg-card p-6 sm:p-8 lg:grid-cols-2 lg:gap-10">
      <div>
        <p className="text-xs font-semibold text-muted-foreground">
          Tu solicitud
        </p>
        <p
          className={cn(
            display,
            "mt-1 text-2xl tracking-[-0.5px] text-foreground",
          )}
        >
          {realtorStatusLabel(status)}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {realtorPlanName(planKey)} · {realtorBillingLabel(billingPeriod)}
        </p>
        <ol className="mt-6 space-y-3">
          {labels.map((label, i) => {
            const done =
              i < step ||
              (i === step && i === 2 && status === "payment_approved");
            const current = i === step && !done;
            return (
              <li key={label} className="flex items-center gap-3 text-sm">
                <span
                  className={cn(
                    "inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    done
                      ? "bg-emerald-600 text-white"
                      : current
                        ? "bg-primary text-primary-foreground"
                        : "border border-border text-muted-foreground",
                  )}
                >
                  {done ? (
                    <Check className="size-3.5 stroke-[3]" aria-hidden />
                  ) : (
                    i + 1
                  )}
                </span>
                <span
                  className={cn(
                    current
                      ? "font-semibold text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
        {paymentReference ? (
          <p className="mt-6 text-sm text-muted-foreground">
            Referencia registrada:{" "}
            <strong className="text-foreground">{paymentReference}</strong>. Te
            avisamos en notificaciones cuando Musas la confirme.
          </p>
        ) : (
          <p className="mt-6 text-sm text-muted-foreground">
            Tu solicitud quedó abierta sin referencia de pago. Escríbele al
            equipo de Musas para completarla.
          </p>
        )}
      </div>
      <PaymentCard period={billingPeriod} />
    </div>
  );
}

export function RealtorSubscriptionsPage() {
  return (
    <AppChrome>
      <main className="flex-1 bg-background">
        <BackendGate feature="Suscripciones Realtor">
          <RealtorSubscriptionsContent />
        </BackendGate>
      </main>
    </AppChrome>
  );
}
