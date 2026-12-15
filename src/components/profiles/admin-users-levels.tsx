"use client";

import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

const err = (e: unknown) =>
  toast.error(e instanceof Error ? e.message : "Error");

/** Admin: niveles (Musa), formación y usuario público, + reportes de perfiles. */
export function AdminUsersLevels() {
  const users = useQuery(api.profiles.listUsersAdmin, {});
  const reports = useQuery(api.profiles.listOpenProfileReportsAdmin, {});
  const setReport = useMutation(api.profiles.setProfileReportStatus);
  const [q, setQ] = useState("");

  const rows = (users ?? [])
    .filter((u) => {
      const t = q.trim().toLowerCase();
      if (!t) return true;
      return `${u.name ?? ""} ${u.email} ${u.username ?? ""}`
        .toLowerCase()
        .includes(t);
    })
    .sort(
      (a, b) =>
        Number(b.isMusa) - Number(a.isMusa) ||
        Number(b.realtorActive) - Number(a.realtorActive) ||
        b.createdAt - a.createdAt,
    );

  return (
    <>
      {(reports?.length ?? 0) > 0 ? (
        <section>
          <h2 className="text-lg font-semibold text-foreground">
            Reportes de perfiles
          </h2>
          <ul className="mt-4 space-y-3">
            {(reports ?? []).map((r) => (
              <li
                key={r._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/20 px-4 py-3 text-sm"
              >
                <div>
                  <p className="text-foreground">
                    {r.profileName} · {r.reason}
                  </p>
                  {r.details ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {r.details}
                    </p>
                  ) : null}
                </div>
                <div className="flex gap-2">
                  {r.profileUsername ? (
                    <Link
                      href={`/${r.profileUsername}`}
                      className="rounded-full border border-border px-3 py-1.5 text-xs text-foreground"
                    >
                      Ver
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    className="rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground"
                    onClick={() =>
                      void setReport({ id: r._id, status: "reviewed" })
                        .then(() => toast.success("Revisado"))
                        .catch(err)
                    }
                  >
                    Revisado
                  </button>
                  <button
                    type="button"
                    className="rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground"
                    onClick={() =>
                      void setReport({ id: r._id, status: "dismissed" })
                        .then(() => toast.success("Descartado"))
                        .catch(err)
                    }
                  >
                    Descartar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h2 className="text-lg font-semibold text-foreground">
          Usuarios y niveles
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Marca Musa ✦, registra cursos y edita el usuario público. Tienen
          página: agentes con plan activo, Musas y admins.
        </p>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nombre, email o usuario"
          className="mt-4 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground sm:max-w-sm"
        />
        <ul className="mt-4 space-y-2">
          {rows.map((u) => (
            <UserRow key={u._id} user={u} />
          ))}
        </ul>
      </section>
    </>
  );
}

type Row = {
  _id: Id<"users">;
  name?: string;
  email: string;
  role: "user" | "admin";
  accountKind: "particular" | "realtor" | null;
  username: string | null;
  isMusa: boolean;
  courses: { name: string; completedAt: number }[];
  realtorActive: boolean;
};

function UserRow({ user }: { user: Row }) {
  const setMusa = useMutation(api.profiles.setMusa);
  const addCourse = useMutation(api.profiles.addCourse);
  const removeCourse = useMutation(api.profiles.removeCourse);
  const setUsername = useMutation(api.profiles.adminSetUsername);
  const [open, setOpen] = useState(false);
  const [course, setCourse] = useState("");
  const [username, setUsernameDraft] = useState(user.username ?? "");
  const hasPage = user.isMusa || user.role === "admin" || user.realtorActive;

  return (
    <li className="rounded-xl border border-border px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-foreground">
            {user.name ?? user.email}
            {user.isMusa ? (
              <span className="ml-2 text-[color:var(--realtor-amber)]">· Musa ✦</span>
            ) : null}
            {user.realtorActive ? (
              <span className="ml-2 text-emerald-600 dark:text-emerald-400">
                · Agente verificado
              </span>
            ) : null}
            {user.role === "admin" ? (
              <span className="ml-2 text-muted-foreground">· admin</span>
            ) : null}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {user.email}
            {user.username && hasPage ? (
              <>
                {" · "}
                <Link href={`/${user.username}`} className="text-neon hover:underline">
                  @{user.username}
                </Link>
              </>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="text-neon hover:underline"
            onClick={() =>
              void setMusa({ userId: user._id, isMusa: !user.isMusa })
                .then(() =>
                  toast.success(user.isMusa ? "Musa retirado" : "Marcado como Musa"),
                )
                .catch(err)
            }
          >
            {user.isMusa ? "Quitar Musa" : "Marcar Musa"}
          </button>
          <button
            type="button"
            className="text-muted-foreground hover:underline"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
          >
            {open ? "Cerrar" : `Cursos (${user.courses.length}) y usuario`}
          </button>
        </div>
      </div>
      {open ? (
        <div className="mt-3 space-y-3 border-t border-border pt-3">
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void setUsername({ userId: user._id, username })
                .then(() => toast.success("Usuario actualizado"))
                .catch(err);
            }}
          >
            <span className="text-xs text-muted-foreground">Usuario</span>
            <input
              value={username}
              onChange={(e) =>
                setUsernameDraft(
                  e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ""),
                )
              }
              maxLength={30}
              className="w-48 rounded-lg border border-border bg-background px-2 py-1 text-sm text-foreground"
            />
            <button type="submit" className="text-xs text-neon hover:underline">
              Guardar
            </button>
          </form>
          <ul className="space-y-1">
            {user.courses.map((c, i) => (
              <li key={`${c.name}-${i}`} className="flex items-center gap-2 text-xs">
                <span className="text-foreground">{c.name}</span>
                <span className="text-muted-foreground">
                  {new Date(c.completedAt).toLocaleDateString("es-VE")}
                </span>
                <button
                  type="button"
                  className="text-muted-foreground hover:text-amber-600"
                  onClick={() =>
                    void removeCourse({ userId: user._id, index: i }).catch(err)
                  }
                >
                  Quitar
                </button>
              </li>
            ))}
          </ul>
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void addCourse({ userId: user._id, name: course })
                .then(() => {
                  setCourse("");
                  toast.success("Curso agregado");
                })
                .catch(err);
            }}
          >
            <input
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              placeholder="Nombre del curso completado"
              className="w-64 rounded-lg border border-border bg-background px-2 py-1 text-sm text-foreground"
            />
            <button type="submit" className="text-xs text-neon hover:underline">
              Agregar curso
            </button>
          </form>
        </div>
      ) : null}
    </li>
  );
}
