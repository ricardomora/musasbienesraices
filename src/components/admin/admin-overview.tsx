"use client";

import Link from "next/link";
import { reportReasonLabel } from "@/lib/report-reasons";
import { AdminPageHeader } from "./admin-shell";
import { RealtorRequestCard, ReviewRow } from "./admin-sections";
import { useAdminData } from "./use-admin-data";

const card = "rounded-2xl border border-border bg-card";

function KpiCard({
  href,
  label,
  value,
  hint,
}: {
  href: string;
  label: string;
  value: number;
  hint: string;
}) {
  return (
    <Link
      href={href}
      className={`${card} flex flex-col gap-1 p-4 transition-colors hover:bg-accent`}
    >
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="font-heading text-4xl font-semibold text-neon">
        {value}
      </span>
      <span className="text-sm text-foreground">{hint} →</span>
    </Link>
  );
}

/** /admin: lo que necesita atención hoy. El detalle vive en cada sección. */
export function AdminOverview() {
  const {
    loading,
    counts,
    listingReports,
    paymentsToConfirm,
    reviewQueue,
  } = useAdminData();

  const nothingPending =
    !loading &&
    counts.reports === 0 &&
    counts.payments === 0 &&
    counts.review === 0;

  return (
    <>
      <AdminPageHeader
        title="Hoy necesita tu atención"
        description="Cada tarjeta abre su sección. Abajo, lo más urgente para resolver aquí mismo."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          href="/admin/reportes"
          label="Reportes abiertos"
          value={counts.reports}
          hint="Fichas y perfiles"
        />
        <KpiCard
          href="/admin/revision"
          label="Fichas sin revisar"
          value={counts.review}
          hint="Revisado por Musas"
        />
        <KpiCard
          href="/admin/realtors"
          label="Pagos por confirmar"
          value={counts.payments}
          hint="Plan Realtor"
        />
        <KpiCard
          href="/admin/preferencial"
          label="Preferencial abiertas"
          value={counts.preferential}
          hint="Coordinar por WhatsApp"
        />
      </div>

      <section className="mt-10 space-y-8">
        {nothingPending ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground">
            Todo al día: sin reportes, pagos ni fichas por revisar.
          </p>
        ) : null}

        {listingReports.length > 0 ? (
          <div>
            <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">
              Reportes recientes
            </h2>
            <ul className={`${card} divide-y divide-border`}>
              {listingReports.slice(0, 3).map((r) => (
                <li
                  key={r._id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <span className="text-foreground">
                    {r.listingTitle} · {reportReasonLabel(r.reason)}
                  </span>
                  <Link
                    href="/admin/reportes"
                    className="text-neon hover:underline"
                  >
                    Resolver
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {paymentsToConfirm.length > 0 ? (
          <div>
            <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">
              Pagos Realtor por confirmar
            </h2>
            <ul className="space-y-3">
              {paymentsToConfirm.slice(0, 3).map((r) => (
                <RealtorRequestCard key={r._id} r={r} />
              ))}
            </ul>
            {paymentsToConfirm.length > 3 ? (
              <Link
                href="/admin/realtors"
                className="mt-3 inline-block text-sm text-neon hover:underline"
              >
                Ver los {paymentsToConfirm.length} pagos
              </Link>
            ) : null}
          </div>
        ) : null}

        {reviewQueue.length > 0 ? (
          <div>
            <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">
              Últimas fichas por revisar
            </h2>
            <ul className="space-y-3">
              {reviewQueue.slice(0, 3).map((l) => (
                <ReviewRow key={l._id} listing={l} />
              ))}
            </ul>
            {reviewQueue.length > 3 ? (
              <Link
                href="/admin/revision"
                className="mt-3 inline-block text-sm text-neon hover:underline"
              >
                Ver las {reviewQueue.length} fichas
              </Link>
            ) : null}
          </div>
        ) : null}
      </section>

      <div className="mt-10 grid gap-3 text-sm sm:grid-cols-3">
        <div className="rounded-xl bg-accent px-4 py-3">
          <p className="text-muted-foreground">Publicadas</p>
          <p className="text-lg font-semibold text-foreground">
            {counts.published} de {counts.listings} fichas
          </p>
        </div>
        <div className="rounded-xl bg-accent px-4 py-3">
          <p className="text-muted-foreground">Revisadas por Musas</p>
          <p className="text-lg font-semibold text-foreground">
            {counts.reviewed}
          </p>
        </div>
        <div className="rounded-xl bg-accent px-4 py-3">
          <p className="text-muted-foreground">Asesores verificados</p>
          <p className="text-lg font-semibold text-foreground">
            {counts.verifiedRealtors} de {counts.realtors}
          </p>
        </div>
      </div>
    </>
  );
}

