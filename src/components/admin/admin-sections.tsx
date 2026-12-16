"use client";

import { useMutation } from "convex/react";
import Link from "next/link";
import { toast } from "sonner";
import { api } from "../../../convex/_generated/api";
import { reportReasonLabel } from "@/lib/report-reasons";
import { formatPrice } from "@/lib/money";
import {
  AdminProfileReports,
  AdminUsersLevels,
} from "@/components/profiles/admin-users-levels";
import {
  packageName,
  PREFERENTIAL_STATUS_LABELS,
  type PreferentialStatus,
} from "@/lib/preferential-packages";
import {
  REALTOR_STATUS_LABELS,
  realtorBillingLabel,
  realtorPlanName,
  type RealtorRequestStatus,
} from "@/lib/realtor-plans";
import { AdminPageHeader, EmptyState } from "./admin-shell";
import { toastError, useAdminData } from "./use-admin-data";

const STATUSES = Object.keys(
  PREFERENTIAL_STATUS_LABELS,
) as PreferentialStatus[];

const REALTOR_STATUSES = Object.keys(
  REALTOR_STATUS_LABELS,
) as RealtorRequestStatus[];

const pill =
  "inline-flex min-h-9 items-center rounded-full border border-border px-3 text-xs text-foreground hover:bg-accent";
const pillPrimary =
  "inline-flex min-h-9 items-center rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90";
const pillMuted =
  "inline-flex min-h-9 items-center rounded-full border border-border px-3 text-xs text-muted-foreground hover:bg-accent";
const card = "rounded-2xl border border-border bg-card";

/* ───────────────────────── Reportes ───────────────────────── */

export function AdminReportsSection() {
  const { listingReports, counts } = useAdminData();
  const setListingStatus = useMutation(api.listings.setListingStatus);
  const setReportStatus = useMutation(api.reports.setStatus);

  return (
    <>
      <AdminPageHeader
        title="Reportes"
        description="El comprador reporta; tú pausas la ficha o descartas el reporte."
      />
      <h2 className="mb-3 text-sm font-semibold text-foreground">
        Fichas · {listingReports.length}
      </h2>
      {listingReports.length === 0 ? (
        <EmptyState>Sin reportes de fichas abiertos.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {listingReports.map((r) => (
            <li
              key={r._id}
              className={`${card} flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm`}
            >
              <div className="min-w-0">
                <p className="font-medium text-foreground">
                  {r.listingTitle} · {reportReasonLabel(r.reason)}
                </p>
                {r.details ? (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {r.details}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {r.listingSlug ? (
                  <Link href={`/inmuebles/${r.listingSlug}`} className={pill}>
                    Ver ficha
                  </Link>
                ) : null}
                <button
                  type="button"
                  className={pillMuted}
                  onClick={() =>
                    void setReportStatus({ id: r._id, status: "dismissed" })
                      .then(() => toast.success("Descartado"))
                      .catch(toastError)
                  }
                >
                  Descartar
                </button>
                {r.listingStatus === "published" ? (
                  <button
                    type="button"
                    className={pillPrimary}
                    onClick={() =>
                      void setListingStatus({
                        id: r.listingId,
                        status: "paused",
                      })
                        .then(() =>
                          setReportStatus({ id: r._id, status: "reviewed" }),
                        )
                        .then(() => toast.success("Pausada y reporte cerrado"))
                        .catch(toastError)
                    }
                  >
                    Pausar ficha
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      <h2 className="mb-3 mt-10 text-sm font-semibold text-foreground">
        Perfiles · {counts.reports - listingReports.length}
      </h2>
      <AdminProfileReports />
    </>
  );
}

/* ───────────────────────── Por revisar ───────────────────────── */

export function AdminReviewSection() {
  const { reviewQueue } = useAdminData();
  return (
    <>
      <AdminPageHeader
        title="Por revisar"
        description="La ficha ya está a la venta. Revisa fotos, precio y descripción; marca Revisado por Musas o pausa si es basura."
      />
      {reviewQueue.length === 0 ? (
        <EmptyState>Nada pendiente. Las nuevas publicaciones aparecen aquí.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {reviewQueue.map((l) => (
            <ReviewRow key={l._id} listing={l} />
          ))}
        </ul>
      )}
    </>
  );
}

type AdminListing = ReturnType<typeof useAdminData>["listings"][number];

export function ReviewRow({ listing: l }: { listing: AdminListing }) {
  const setListingStatus = useMutation(api.listings.setListingStatus);
  const setTrustBadge = useMutation(api.listings.setTrustBadge);
  return (
    <li
      className={`${card} flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm`}
    >
      <div className="min-w-0">
        <p className="font-medium text-foreground">
          {l.title} · {l.neighborhood || "sin sector"} ·{" "}
          {formatPrice(l.priceUsd, l.operationType)}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {l.type} · {l.cityId} · {l.images.length} foto
          {l.images.length === 1 ? "" : "s"}
          {l.contactWhatsapp ? ` · WA ${l.contactWhatsapp}` : " · sin WhatsApp"}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/inmuebles/${l.slug}`} className={pill}>
          Ver ficha
        </Link>
        <button
          type="button"
          className={pillMuted}
          onClick={() =>
            void setListingStatus({ id: l._id, status: "paused" })
              .then(() => toast.success("Pausada"))
              .catch(toastError)
          }
        >
          Pausar
        </button>
        <button
          type="button"
          className={pillPrimary}
          onClick={() =>
            void setTrustBadge({ id: l._id, trustBadge: "musas_reviewed" })
              .then(() => toast.success("Marcada como Revisado por Musas"))
              .catch(toastError)
          }
        >
          Marcar Revisado
        </button>
      </div>
    </li>
  );
}

/* ───────────────────────── Todos los inmuebles ───────────────────────── */

export function AdminListingsSection() {
  const { listings, counts } = useAdminData();
  const setListingStatus = useMutation(api.listings.setListingStatus);
  const setTrustBadge = useMutation(api.listings.setTrustBadge);

  return (
    <>
      <AdminPageHeader
        title="Todos los inmuebles"
        description={`${counts.published} publicadas de ${counts.listings} fichas · ${counts.reviewed} revisadas por Musas.`}
      />
      {listings.length === 0 ? (
        <EmptyState>
          Sin fichas. Carga el catálogo demo en{" "}
          <Link href="/admin/datos" className="text-neon hover:underline">
            Datos de prueba
          </Link>{" "}
          o espera la primera publicación real.
        </EmptyState>
      ) : (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 font-medium">Ficha</th>
                <th className="px-3 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((l) => (
                <tr key={l._id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <Link
                      href={`/inmuebles/${l.slug}`}
                      className="font-medium text-foreground hover:text-neon"
                    >
                      {l.title}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-muted-foreground">
                    {l.status}
                    {l.trustBadge === "musas_reviewed" ? (
                      <span className="ml-2 text-neon">· Revisado</span>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      {l.trustBadge === "musas_reviewed" ? (
                        <button
                          type="button"
                          className={pillMuted}
                          onClick={() =>
                            void setTrustBadge({ id: l._id, trustBadge: "none" })
                              .then(() => toast.success("Revisado quitado"))
                              .catch(toastError)
                          }
                        >
                          Quitar Revisado
                        </button>
                      ) : l.status === "published" ? (
                        <button
                          type="button"
                          className={pill}
                          onClick={() =>
                            void setTrustBadge({
                              id: l._id,
                              trustBadge: "musas_reviewed",
                            })
                              .then(() => toast.success("Marcada como Revisado"))
                              .catch(toastError)
                          }
                        >
                          Marcar Revisado
                        </button>
                      ) : null}
                      {l.status === "published" ? (
                        <button
                          type="button"
                          className={pillMuted}
                          onClick={() =>
                            void setListingStatus({ id: l._id, status: "paused" })
                              .then(() => toast.success("Pausada"))
                              .catch(toastError)
                          }
                        >
                          Pausar
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

/* ───────────────────────── Solicitudes Realtor ───────────────────────── */

type RealtorRequest = ReturnType<typeof useAdminData>["realtorRequests"][number];

export function RealtorRequestCard({ r }: { r: RealtorRequest }) {
  const updateRealtorStatus = useMutation(api.realtors.updateStatus);
  const approveRealtorPayment = useMutation(api.realtors.approvePaymentAndActivate);
  const setRealtorVerified = useMutation(api.realtors.setVerified);

  return (
    <li className={`${card} p-4 text-sm`}>
      <p className="font-medium text-foreground">
        {r.userName ?? r.userEmail} · {realtorPlanName(r.planKey)} ·{" "}
        {realtorBillingLabel(r.billingPeriod)}
        {r.realtorVerified ? (
          <span className="ml-2 text-neon">· Verificado</span>
        ) : null}
      </p>
      <div className="mt-1 space-y-0.5 text-muted-foreground">
        {r.contactPhone ? <p>WhatsApp: {r.contactPhone}</p> : null}
        {r.notes ? <p>{r.notes}</p> : null}
        {r.paymentReference ? (
          <p className="text-foreground">
            Ref. pago: <span className="font-semibold">{r.paymentReference}</span>
          </p>
        ) : (
          <p>Sin referencia de pago aún</p>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="block space-y-1">
          <span className="text-xs text-muted-foreground">Estado</span>
          <select
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground sm:w-auto"
            value={r.status}
            onChange={(e) =>
              void updateRealtorStatus({
                id: r._id,
                status: e.target.value as RealtorRequestStatus,
              })
                .then(() => toast.success("Estado actualizado"))
                .catch(toastError)
            }
          >
            {REALTOR_STATUSES.map((s) => (
              <option key={s} value={s}>
                {REALTOR_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        {r.status === "payment_submitted" || r.status === "payment_approved" ? (
          <button
            type="button"
            className={pillPrimary}
            onClick={() =>
              void approveRealtorPayment({ id: r._id })
                .then(() =>
                  toast.success(
                    "Pago confirmado · Plan Agente activo · Realtor Verificado",
                  ),
                )
                .catch(toastError)
            }
          >
            Confirmar pago y activar
          </button>
        ) : null}
        <button
          type="button"
          className={pillMuted}
          onClick={() =>
            void setRealtorVerified({
              userId: r.userId,
              verified: !r.realtorVerified,
            })
              .then(() =>
                toast.success(
                  r.realtorVerified ? "Verificado quitado" : "Realtor Verificado",
                ),
              )
              .catch(toastError)
          }
        >
          {r.realtorVerified ? "Quitar Verificado" : "Marcar Verificado"}
        </button>
      </div>
    </li>
  );
}

export function AdminRealtorSection() {
  const { realtorRequests, counts } = useAdminData();
  const open = realtorRequests.filter(
    (r) =>
      r.status === "requested" ||
      r.status === "reviewing" ||
      r.status === "payment_submitted" ||
      r.status === "payment_approved",
  );
  const closed = realtorRequests.filter((r) => !open.includes(r));

  return (
    <>
      <AdminPageHeader
        title="Solicitudes Realtor"
        description="Solicitud → pago móvil → referencia → confirmas el pago (activa Verificado y avisa al agente)."
      />
      <h2 className="mb-3 text-sm font-semibold text-foreground">
        Abiertas · {counts.realtor}
      </h2>
      {open.length === 0 ? (
        <EmptyState>Sin solicitudes abiertas.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {open.map((r) => (
            <RealtorRequestCard key={r._id} r={r} />
          ))}
        </ul>
      )}
      {closed.length > 0 ? (
        <details className="mt-10">
          <summary className="cursor-pointer text-sm font-semibold text-foreground">
            Historial · {closed.length}
          </summary>
          <ul className="mt-3 space-y-3">
            {closed.map((r) => (
              <RealtorRequestCard key={r._id} r={r} />
            ))}
          </ul>
        </details>
      ) : null}
    </>
  );
}

/* ───────────────────────── Asesores y niveles ───────────────────────── */

export function AdminAdvisorsSection() {
  const { realtors, counts } = useAdminData();
  const setRealtorVerified = useMutation(api.realtors.setVerified);

  return (
    <>
      <AdminPageHeader
        title="Asesores y niveles"
        description={`${counts.verifiedRealtors} de ${counts.realtors} cuentas Realtor verificadas. Aquí marcas Musa ✦, cursos y usuario público.`}
      />
      <div className="space-y-12">
        <AdminUsersLevels />
        <section>
          <h2 className="text-lg font-semibold text-foreground">
            Cuentas Realtor
          </h2>
          {realtors.length === 0 ? (
            <div className="mt-4">
              <EmptyState>Nadie eligió cuenta Realtor aún.</EmptyState>
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {realtors.map((u) => (
                <li
                  key={u._id}
                  className={`${card} flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm`}
                >
                  <span className="text-foreground">
                    {u.name ?? u.email}
                    <span
                      className={
                        u.realtorVerified
                          ? "ml-2 text-neon"
                          : "ml-2 text-muted-foreground"
                      }
                    >
                      · {u.realtorVerified ? "Verificado" : "sin verificar"}
                    </span>
                  </span>
                  <button
                    type="button"
                    className={pill}
                    onClick={() =>
                      void setRealtorVerified({
                        userId: u._id,
                        verified: !u.realtorVerified,
                      })
                        .then(() => toast.success("Actualizado"))
                        .catch(toastError)
                    }
                  >
                    {u.realtorVerified ? "Quitar Verificado" : "Verificar"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

/* ───────────────────────── Preferencial ───────────────────────── */

export function AdminPreferentialSection() {
  const { preferential } = useAdminData();
  const updateStatus = useMutation(api.preferential.updateStatus);

  return (
    <>
      <AdminPageHeader
        title="Preferencial"
        description="Lee el WhatsApp, actualiza el estado y coordina o cobra fuera de Musas."
      />
      {preferential.length === 0 ? (
        <EmptyState>
          Sin solicitudes. Cuando llegue una, cambia el estado y escribe al
          teléfono del vendedor.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {preferential.map((r) => (
            <li key={r._id} className={`${card} p-4 text-sm`}>
              <p className="font-medium text-foreground">
                {r.userName ?? r.userEmail} ·{" "}
                {r.packageKeys.map(packageName).join(" · ")}
              </p>
              <div className="mt-1 space-y-0.5 text-muted-foreground">
                <p>
                  {r.contactPhone
                    ? `WhatsApp: ${r.contactPhone}`
                    : "Sin teléfono: revisa notas o email"}
                </p>
                {r.listingTitle ? <p>{r.listingTitle}</p> : null}
                {r.notes ? <p>{r.notes}</p> : null}
              </div>
              <label className="mt-3 block space-y-1">
                <span className="text-xs text-muted-foreground">Estado</span>
                <select
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground sm:w-auto"
                  value={r.status}
                  onChange={(e) =>
                    void updateStatus({
                      id: r._id,
                      status: e.target.value as PreferentialStatus,
                    })
                      .then(() => toast.success("Estado actualizado"))
                      .catch(toastError)
                  }
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {PREFERENTIAL_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </label>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/* ───────────────────────── Datos de prueba ───────────────────────── */

export function AdminTestDataSection() {
  const seed = useMutation(api.seed.seedDemoListings);
  const clearMarketplace = useMutation(api.seed.clearMarketplaceData);

  return (
    <>
      <AdminPageHeader
        title="Datos de prueba"
        description="Herramientas para preparar el catálogo. Úsalas con cuidado en producción."
      />
      <div className="grid gap-4 md:grid-cols-2">
        <section className={`${card} p-5`}>
          <h2 className="font-semibold text-foreground">Cargar catálogo demo</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Crea inmuebles de ejemplo en venta. Si ya existen, no duplica nada.
          </p>
          <button
            type="button"
            className={`${pill} mt-4`}
            onClick={() =>
              void seed({})
                .then((r) =>
                  toast.success(
                    r.created > 0
                      ? `Listo: ${r.created} inmuebles demo`
                      : "El catálogo demo ya existía (0 nuevos)",
                  ),
                )
                .catch(toastError)
            }
          >
            Cargar demo
          </button>
        </section>
        <section className="rounded-2xl border border-destructive/40 bg-card p-5">
          <h2 className="font-semibold text-foreground">Limpiar datos</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Borra todos los inmuebles, preguntas, favoritos, reportes y
            solicitudes. Se conservan las cuentas de usuario. No se puede
            deshacer.
          </p>
          <button
            type="button"
            className="mt-4 inline-flex min-h-9 items-center rounded-full border border-destructive/60 px-3 text-xs font-semibold text-destructive hover:bg-destructive/10"
            onClick={() => {
              if (
                !window.confirm(
                  "¿Borrar todos los inmuebles, Q&A, favoritos, reportes y solicitudes? Se conservan las cuentas de usuario. No se puede deshacer.",
                )
              ) {
                return;
              }
              void clearMarketplace({})
                .then((r) =>
                  toast.success(
                    `Catálogo limpio: ${r.listings} fichas · ${r.questions} preguntas · ${r.preferentialRequests + r.realtorSubscriptionRequests} solicitudes`,
                  ),
                )
                .catch(toastError);
            }}
          >
            Borrar catálogo
          </button>
        </section>
      </div>
    </>
  );
}
