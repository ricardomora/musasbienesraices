"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { UserRow } from "@/components/profiles/admin-users-levels";
import { REALTOR_STATUS_LABELS, realtorPlanName } from "@/lib/realtor-plans";
import { cn } from "@/lib/utils";
import { AdminPageHeader, EmptyState } from "./admin-shell";
import { toastError } from "./use-admin-data";

const card = "rounded-2xl border border-border bg-card";
const pill =
  "inline-flex min-h-9 items-center rounded-full border border-border px-3 text-xs text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50";
const pillPrimary =
  "inline-flex min-h-9 items-center rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

const fmtDate = (ms: number) =>
  new Date(ms).toLocaleDateString("es-VE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

type Account = NonNullable<
  ReturnType<typeof useQuery<typeof api.accounts.listAccounts>>
>[number];

function Tag({
  children,
  tone = "soft",
}: {
  children: React.ReactNode;
  tone?: "soft" | "strong" | "muted";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold",
        tone === "strong" && "bg-primary text-primary-foreground",
        tone === "soft" && "bg-neon-soft text-neon",
        tone === "muted" && "bg-muted text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}

function AccountTags({ a }: { a: Account }) {
  return (
    <div className="flex flex-wrap gap-1">
      {a.role === "admin" ? <Tag tone="strong">Admin</Tag> : null}
      {a.isMusa ? <Tag>Musa ✦</Tag> : null}
      {a.realtorActive ? (
        <Tag>
          Verificado{a.planEndsAt ? ` · hasta ${fmtDate(a.planEndsAt)}` : ""}
          {a.planCourtesy ? " · cortesía" : ""}
        </Tag>
      ) : a.accountKind === "realtor" ? (
        <Tag tone="muted">Sin plan</Tag>
      ) : null}
    </div>
  );
}

const FILTERS = [
  { key: "all", label: "Todas" },
  { key: "admin", label: "Admins" },
  { key: "musa", label: "Musas" },
  { key: "verified", label: "Agentes verificados" },
  { key: "realtor", label: "Realtor sin plan" },
  { key: "particular", label: "Particulares" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

const matches: Record<FilterKey, (a: Account) => boolean> = {
  all: () => true,
  admin: (a) => a.role === "admin",
  musa: (a) => a.isMusa,
  verified: (a) => a.realtorActive,
  realtor: (a) => a.accountKind === "realtor" && !a.realtorActive,
  particular: (a) => a.accountKind !== "realtor",
};

/* ───────────────────────── Lista ───────────────────────── */

export function AdminAccountsList() {
  const accounts = useQuery(api.accounts.listAccounts, {});
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (accounts ?? []).filter(
      (a) =>
        matches[filter](a) &&
        (!t ||
          `${a.name ?? ""} ${a.email} ${a.username ?? ""}`
            .toLowerCase()
            .includes(t)),
    );
  }, [accounts, q, filter]);

  return (
    <>
      <AdminPageHeader
        title="Cuentas"
        description={
          accounts
            ? `${accounts.length} cuentas registradas. Abre una para ver su información, cambiar su tipo o rol, o darle un plan de cortesía.`
            : "Cargando cuentas…"
        }
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filtrar cuentas"
          className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1"
        >
          {FILTERS.map((f) => {
            const n = (accounts ?? []).filter(matches[f.key]).length;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={cn(
                  "min-h-9 shrink-0 rounded-full px-3 text-xs",
                  filter === f.key
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "border border-border text-foreground hover:bg-accent",
                )}
              >
                {f.label} · {n}
              </button>
            );
          })}
        </div>
        <label className="sr-only" htmlFor="accounts-search">
          Buscar cuenta
        </label>
        <input
          id="accounts-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nombre, correo o usuario"
          className="min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground lg:max-w-xs"
        />
      </div>

      {accounts && rows.length === 0 ? (
        <EmptyState>Ninguna cuenta coincide con la búsqueda.</EmptyState>
      ) : (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 font-medium">Cuenta</th>
                <th className="px-3 py-3 font-medium">Tipo</th>
                <th className="px-3 py-3 font-medium">Etiquetas</th>
                <th className="px-3 py-3 font-medium">Inmuebles</th>
                <th className="px-3 py-3 font-medium">Registro</th>
                <th className="px-4 py-3" aria-label="Abrir" />
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a._id} className="border-t border-border hover:bg-accent/40">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/cuentas/${a._id}`}
                      className="block min-w-0"
                    >
                      <span className="block truncate font-medium text-foreground">
                        {a.name ?? "Sin nombre"}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {a.email}
                      </span>
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-muted-foreground">
                    {a.accountKind === "realtor"
                      ? "Realtor"
                      : a.accountKind === "particular"
                        ? "Particular"
                        : "Sin elegir"}
                  </td>
                  <td className="px-3 py-3">
                    <AccountTags a={a} />
                  </td>
                  <td className="px-3 py-3 text-muted-foreground">
                    {a.listingsPublished} / {a.listingsTotal}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-muted-foreground">
                    {fmtDate(a.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/cuentas/${a._id}`}
                      className="text-neon hover:underline"
                    >
                      Abrir
                    </Link>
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

/* ───────────────────────── Ficha ───────────────────────── */

function isoDate(ms: number) {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const QUICK_PERIODS = [
  { label: "1 mes", days: 30 },
  { label: "3 meses", days: 90 },
  { label: "6 meses", days: 182 },
  { label: "1 año", days: 365 },
];

const STATUS_LABEL: Record<string, string> = {
  draft: "Borrador",
  published: "Publicada",
  paused: "Pausada",
  sold: "Vendida",
};

export function AdminAccountDetail() {
  const params = useParams<{ id: string }>();
  const userId = params.id as Id<"users">;
  const account = useQuery(api.accounts.getAccount, { userId });
  const setAdmin = useMutation(api.accounts.setAdmin);
  const setKind = useMutation(api.accounts.setAccountKind);
  const grantCourtesy = useMutation(api.accounts.grantCourtesyPlan);
  const endPlan = useMutation(api.accounts.endActivePlan);
  const setVerified = useMutation(api.realtors.setVerified);
  const [today] = useState(() => Date.now());
  const [endsOn, setEndsOn] = useState(() => isoDate(today + 30 * DAY_MS));

  if (account === undefined) {
    return <p className="text-sm text-muted-foreground">Cargando cuenta…</p>;
  }
  if (account === null) {
    return (
      <EmptyState>
        No existe esa cuenta.{" "}
        <Link href="/admin/cuentas" className="text-neon hover:underline">
          Volver a Cuentas
        </Link>
      </EmptyState>
    );
  }

  const a = account;
  const adminLocked = a.role === "admin" && (a.envAdmin || a.isMe);

  return (
    <>
      <Link
        href="/admin/cuentas"
        className="mb-4 inline-block text-sm text-muted-foreground hover:text-neon"
      >
        ← Cuentas
      </Link>
      <AdminPageHeader
        title={a.name ?? a.email}
        description={
          <>
            {a.email} · registrada el {fmtDate(a.createdAt)}
            {a.username ? (
              <>
                {" · "}
                <Link href={`/${a.username}`} className="text-neon hover:underline">
                  @{a.username}
                </Link>
              </>
            ) : null}
          </>
        }
        actions={<AccountTags a={a} />}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Rol y tipo */}
        <section className={`${card} p-5`}>
          <h2 className="font-semibold text-foreground">Rol y tipo de cuenta</h2>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <p className="text-foreground">
                {a.role === "admin" ? "Es admin" : "Usuario normal"}
              </p>
              <p className="text-xs text-muted-foreground">
                {a.envAdmin
                  ? "Admin fijo (ADMIN_EMAILS en Convex)."
                  : a.isMe && a.role === "admin"
                    ? "No puedes quitarte el admin a ti mismo."
                    : "Los admins ven y usan todo este panel."}
              </p>
            </div>
            <button
              type="button"
              disabled={adminLocked}
              className={a.role === "admin" ? pill : pillPrimary}
              onClick={() => {
                const makeAdmin = a.role !== "admin";
                if (
                  !window.confirm(
                    makeAdmin
                      ? `¿Hacer admin a ${a.email}? Podrá ver y cambiar todo el panel.`
                      : `¿Quitarle el admin a ${a.email}?`,
                  )
                ) {
                  return;
                }
                void setAdmin({ userId, admin: makeAdmin })
                  .then(() =>
                    toast.success(makeAdmin ? "Ahora es admin" : "Ya no es admin"),
                  )
                  .catch(toastError);
              }}
            >
              {a.role === "admin" ? "Quitar admin" : "Hacer admin"}
            </button>
          </div>

          <div className="mt-5 border-t border-border pt-4">
            <p className="text-sm text-foreground">Tipo de cuenta</p>
            <div
              role="group"
              aria-label="Tipo de cuenta"
              className="mt-2 inline-flex rounded-full bg-muted p-1"
            >
              {(["particular", "realtor"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={a.accountKind === k}
                  className={cn(
                    "min-h-9 rounded-full px-4 text-xs",
                    a.accountKind === k
                      ? "bg-card font-semibold text-foreground shadow-sm"
                      : "text-muted-foreground",
                  )}
                  onClick={() => {
                    if (a.accountKind === k) return;
                    if (
                      k === "particular" &&
                      a.realtorVerified &&
                      !window.confirm(
                        "Pasarla a particular le quita el sello de verificado. ¿Seguir?",
                      )
                    ) {
                      return;
                    }
                    void setKind({ userId, accountKind: k })
                      .then(() => toast.success("Tipo de cuenta actualizado"))
                      .catch(toastError);
                  }}
                >
                  {k === "particular" ? "Particular" : "Realtor"}
                </button>
              ))}
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">WhatsApp</dt>
              <dd className="text-foreground">{a.contactPhone ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Instagram</dt>
              <dd className="truncate text-foreground">{a.contactInstagram ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Zona</dt>
              <dd className="text-foreground">{a.zone ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Reportes de perfil abiertos</dt>
              <dd className="text-foreground">{a.openProfileReports}</dd>
            </div>
          </dl>
        </section>

        {/* Plan Agente */}
        <section className={`${card} p-5`}>
          <h2 className="font-semibold text-foreground">Plan Agente y sello</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {a.realtorActive
              ? `Agente verificado hasta el ${a.planEndsAt ? fmtDate(a.planEndsAt) : "—"}${a.planCourtesy ? " (cortesía)." : " (pagado)."}`
              : a.planEndsAt
                ? `Tiene plan vigente hasta el ${fmtDate(a.planEndsAt)}, pero el sello está apagado.`
                : "Sin plan vigente: sus fichas no muestran el sello de agente."}
          </p>

          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const endsAt = new Date(`${endsOn}T23:59:00`).getTime();
              void grantCourtesy({ userId, endsAt })
                .then(() =>
                  toast.success(
                    `Plan de cortesía activo hasta el ${fmtDate(endsAt)}`,
                  ),
                )
                .catch(toastError);
            }}
          >
            <div className="flex flex-wrap gap-2">
              {QUICK_PERIODS.map((p) => (
                <button
                  key={p.days}
                  type="button"
                  className={pill}
                  onClick={() => setEndsOn(isoDate(Date.now() + p.days * DAY_MS))}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <label className="space-y-1 text-sm">
                <span className="block text-xs text-muted-foreground">Vence el</span>
                <input
                  type="date"
                  required
                  value={endsOn}
                  min={isoDate(today + DAY_MS)}
                  onChange={(e) => setEndsOn(e.target.value)}
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-foreground"
                />
              </label>
              <button type="submit" className={pillPrimary}>
                {a.realtorActive ? "Cambiar vencimiento (cortesía)" : "Activar plan de cortesía"}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              La cuenta pasa a realtor, recibe el sello de agente verificado y una
              notificación.
            </p>
          </form>

          <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
            {a.planEndsAt ? (
              <button
                type="button"
                className={pill}
                onClick={() => {
                  if (!window.confirm("¿Terminar hoy el plan de esta cuenta?")) return;
                  void endPlan({ userId })
                    .then(() => toast.success("Plan terminado"))
                    .catch(toastError);
                }}
              >
                Terminar plan hoy
              </button>
            ) : null}
            {a.accountKind === "realtor" ? (
              <button
                type="button"
                className={pill}
                onClick={() =>
                  void setVerified({ userId, verified: !a.realtorVerified })
                    .then(() => toast.success("Sello actualizado"))
                    .catch(toastError)
                }
              >
                {a.realtorVerified ? "Apagar sello" : "Encender sello"}
              </button>
            ) : null}
          </div>

          {a.realtorRequests.length > 0 ? (
            <ul className="mt-4 space-y-1 border-t border-border pt-4 text-xs text-muted-foreground">
              {a.realtorRequests.slice(0, 5).map((r) => (
                <li key={r._id}>
                  {fmtDate(r.createdAt)} · {r.courtesy ? "Cortesía" : realtorPlanName(r.planKey)} ·{" "}
                  {REALTOR_STATUS_LABELS[r.status]}
                  {r.periodEndsAt ? ` · hasta ${fmtDate(r.periodEndsAt)}` : ""}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      </div>

      {/* Musa, cursos y usuario público */}
      <section className="mt-6">
        <h2 className="mb-3 font-semibold text-foreground">
          Musa, cursos y usuario público
        </h2>
        <ul>
          <UserRow
            defaultOpen
            user={{
              _id: a._id,
              name: a.name ?? undefined,
              email: a.email,
              role: a.role,
              accountKind: a.accountKind,
              username: a.username,
              isMusa: a.isMusa,
              courses: a.courses,
              realtorActive: a.realtorActive,
            }}
          />
        </ul>
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className={`${card} p-5`}>
          <h2 className="font-semibold text-foreground">
            Inmuebles · {a.listings.length}
          </h2>
          {a.listings.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Sin inmuebles.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border text-sm">
              {a.listings.map((l) => (
                <li key={l._id} className="flex items-center justify-between gap-3 py-2">
                  <Link
                    href={`/inmuebles/${l.slug}`}
                    className="truncate text-foreground hover:text-neon"
                  >
                    {l.title}
                  </Link>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {STATUS_LABEL[l.status] ?? l.status}
                    {l.reviewed ? " · Revisado" : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {a.preferentialCount > 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">
              {a.preferentialCount} solicitud(es) Preferencial ·{" "}
              <Link href="/admin/preferencial" className="text-neon hover:underline">
                ver
              </Link>
            </p>
          ) : null}
        </section>

        <section className={`${card} p-5`}>
          <h2 className="font-semibold text-foreground">Historial de cambios</h2>
          {a.changes.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Ningún admin ha cambiado esta cuenta todavía.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {a.changes.map((c) => (
                <li key={c._id}>
                  <span className="text-foreground">{c.detail}</span>
                  <span className="block text-xs text-muted-foreground">
                    {fmtDate(c.createdAt)} · por {c.adminName}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
