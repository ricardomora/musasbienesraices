"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { Check } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { PublicProfileCard } from "@/components/dashboard/public-profile-card";
import { packageName, preferentialStatusLabel } from "@/lib/preferential-packages";
import { REALTOR_STATUS_LABELS, type RealtorRequestStatus } from "@/lib/realtor-plans";

const card = "rounded-2xl border border-border bg-card";

function Kpi({
  href,
  label,
  value,
  hint,
}: {
  href: string;
  label: string;
  value: string | number;
  hint: string;
}) {
  return (
    <Link
      href={href}
      className={`${card} flex flex-col gap-1 p-4 transition-colors hover:bg-accent`}
    >
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="font-heading text-3xl font-semibold text-neon sm:text-4xl">
        {value}
      </span>
      <span className="text-sm text-foreground">{hint} →</span>
    </Link>
  );
}

const fmtDate = (ms: number) =>
  new Date(ms).toLocaleDateString("es-VE", { day: "numeric", month: "short" });

/** /dashboard → Resumen de la cuenta: pendientes, números y atajos. */
export function UserOverview() {
  const s = useQuery(api.dashboard.mySummary, {});

  if (s === undefined) {
    return <p className="px-5 py-10 text-sm text-muted-foreground sm:px-8">Cargando…</p>;
  }
  if (s === null) return null;

  const firstName = s.name?.trim().split(/\s+/)[0];
  const profileDone = s.profile.filter((p) => p.done).length;
  const profileTotal = s.profile.length;
  const isRealtor = s.accountKind === "realtor";

  type Todo = { key: string; title: string; detail: string; href: string; cta: string; primary?: boolean };
  const todos: Todo[] = [
    ...s.unanswered.top.map((q) => ({
      key: q._id,
      title: `Pregunta en ${q.listingTitle}`,
      detail: `«${q.body.length > 90 ? `${q.body.slice(0, 90)}…` : q.body}»`,
      href: "/dashboard/mensajes",
      cta: "Responder",
      primary: true,
    })),
    ...s.listings.drafts.map((d) => ({
      key: d._id,
      title: `Borrador · ${d.title}`,
      detail: d.missing.length
        ? `Le falta: ${d.missing.join(", ")}`
        : "Está completo: ya puedes publicarlo",
      href: `/dashboard/inmuebles/${d._id}`,
      cta: d.missing.length ? "Continuar" : "Publicar",
    })),
    ...(s.plan?.active && s.plan.daysLeft != null && s.plan.daysLeft <= 15
      ? [
          {
            key: "plan",
            title: `Tu Plan Agente vence en ${s.plan.daysLeft} días`,
            detail: "Renuévalo para no perder el sello de agente verificado.",
            href: "/dashboard/cuenta#plan-agente",
            cta: "Renovar",
            primary: true,
          },
        ]
      : []),
    ...s.preferential.map((p) => ({
      key: p._id,
      title: `Preferencial · ${p.packageKeys.map(packageName).join(" + ")}`,
      detail: `Estado: ${preferentialStatusLabel(p.status)}. Musas te escribe por WhatsApp.`,
      href: p.listingId ? `/dashboard/inmuebles/${p.listingId}` : "/dashboard/inmuebles",
      cta: "Ver detalle",
    })),
  ];

  let planValue = "—";
  let planHint = "Ver planes";
  if (s.plan?.active) {
    planValue = s.plan.daysLeft != null ? `${s.plan.daysLeft} días` : "Activo";
    planHint = s.plan.endsAt
      ? `Vence el ${fmtDate(s.plan.endsAt)}${s.plan.courtesy ? " · cortesía" : ""}`
      : "Plan activo";
  } else if (s.plan?.endsAt) {
    planValue = s.plan.daysLeft != null ? `${s.plan.daysLeft} días` : "Activo";
    planHint = "Plan pagado, sello apagado · escribe a Musas";
  } else if (s.plan?.openRequestStatus) {
    planValue = "En curso";
    planHint =
      REALTOR_STATUS_LABELS[s.plan.openRequestStatus as RealtorRequestStatus] ??
      "Solicitud abierta";
  } else if (isRealtor) {
    planValue = "Sin plan";
    planHint = "Activar Plan Agente";
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 lg:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">
        {firstName ? `Hola, ${firstName}` : "Tu panel"}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Esto es lo que pasa con tus inmuebles y tu cuenta.
      </p>

      {profileDone < profileTotal ? (
        <section className={`${card} mt-6 p-5`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold text-foreground">
              Completa tu perfil · {profileDone} de {profileTotal}
            </h2>
            <span className="text-xs text-muted-foreground">
              Un perfil completo genera más confianza y contactos
            </span>
          </div>
          <div className="mt-3 h-2 rounded-full bg-muted">
            <div
              className="h-2 rounded-full bg-primary"
              style={{ width: `${Math.round((profileDone / profileTotal) * 100)}%` }}
            />
          </div>
          <ul className="mt-3 flex flex-wrap gap-2 text-sm">
            {s.profile.map((p) =>
              p.done ? (
                <li
                  key={p.key}
                  className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-foreground"
                >
                  <Check className="size-3.5 text-neon" aria-hidden />
                  {p.label}
                </li>
              ) : (
                <li key={p.key}>
                  <Link
                    href={
                      p.key === "zone" || p.key === "bio" || p.key === "photo"
                        ? s.publicProfile
                          ? "/dashboard/perfil"
                          : "/dashboard/cuenta"
                        : "/dashboard/cuenta"
                    }
                    className="inline-flex rounded-full border border-neon/40 px-3 py-1.5 text-neon hover:bg-accent"
                  >
                    Agregar {p.label.toLowerCase()}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </section>
      ) : null}

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          href="/dashboard/inmuebles"
          label="Publicados"
          value={s.listings.published}
          hint={`${s.listings.draft} borrador · ${s.listings.paused} pausado`}
        />
        <Kpi
          href="/dashboard/mensajes"
          label="Preguntas sin responder"
          value={s.unanswered.count}
          hint="Responder"
        />
        {s.plan ? (
          <Kpi
            href="/dashboard/cuenta#plan-agente"
            label="Plan Agente"
            value={planValue}
            hint={planHint}
          />
        ) : (
          <Kpi
            href="/dashboard/favoritos"
            label="Tus favoritos"
            value={s.favorites.count}
            hint={s.favorites.priceDrops ? `${s.favorites.priceDrops} bajaron de precio` : "Ver guardados"}
          />
        )}
        <Kpi
          href="/dashboard/inmuebles"
          label="Guardados por compradores"
          value={s.savedByOthers}
          hint="En tus fichas publicadas"
        />
      </div>

      <section className={`${card} mt-6 overflow-hidden`}>
        <h2 className="border-b border-border px-5 py-4 font-semibold text-foreground">
          Para hacer
        </h2>
        {todos.length === 0 ? (
          <p className="px-5 py-6 text-sm text-muted-foreground">
            Todo al día.{" "}
            {s.listings.total === 0 ? (
              <>
                ¿Tienes un inmueble para vender?{" "}
                <Link href="/publicar" className="text-neon hover:underline">
                  Publícalo gratis
                </Link>
                .
              </>
            ) : null}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {todos.map((t) => (
              <li
                key={t.key}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{t.title}</p>
                  <p className="text-sm text-muted-foreground">{t.detail}</p>
                </div>
                <Link
                  href={t.href}
                  className={
                    t.primary
                      ? "inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
                      : "inline-flex min-h-10 items-center rounded-full border border-border px-4 text-sm text-foreground hover:bg-accent"
                  }
                >
                  {t.cta}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link href="/dashboard/favoritos" className={`${card} block p-5 hover:bg-accent`}>
          <h2 className="font-semibold text-foreground">Tus favoritos</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {s.favorites.count === 0
              ? "Aún no guardas inmuebles. Toca el corazón en una ficha."
              : `${s.favorites.count} guardado${s.favorites.count === 1 ? "" : "s"}${s.favorites.priceDrops ? ` · ${s.favorites.priceDrops} bajó de precio` : ""}`}
          </p>
        </Link>
        <Link href="/dashboard/mensajes#preguntas-que-hice" className={`${card} block p-5 hover:bg-accent`}>
          <h2 className="font-semibold text-foreground">Preguntas que hiciste</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {s.asked.total === 0
              ? "Pregunta en cualquier ficha y aquí verás la respuesta."
              : `${s.asked.answered} respondida${s.asked.answered === 1 ? "" : "s"} · ${s.asked.total - s.asked.answered} esperando`}
          </p>
        </Link>
      </div>

      {s.publicProfile ? (
        <div className="mt-6">
          <PublicProfileCard />
        </div>
      ) : null}
    </div>
  );
}
