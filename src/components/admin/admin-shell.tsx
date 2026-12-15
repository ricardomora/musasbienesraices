"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { cn } from "@/lib/utils";
import { useAdminData } from "./use-admin-data";

type CountKey = "reports" | "review" | "realtor" | "preferential";

type NavItem = {
  href: string;
  label: string;
  count?: CountKey;
  /** Rojo vino lleno = urge; suave = pendiente normal. */
  urgent?: boolean;
};

const GROUPS: { title?: string; items: NavItem[] }[] = [
  { items: [{ href: "/admin", label: "Resumen" }] },
  {
    title: "Moderación",
    items: [
      { href: "/admin/reportes", label: "Reportes", count: "reports", urgent: true },
      { href: "/admin/revision", label: "Por revisar", count: "review" },
      { href: "/admin/inmuebles", label: "Todos los inmuebles" },
    ],
  },
  {
    title: "Asesores y planes",
    items: [
      { href: "/admin/realtors", label: "Solicitudes Realtor", count: "realtor", urgent: true },
      { href: "/admin/asesores", label: "Asesores y niveles" },
      { href: "/admin/preferencial", label: "Preferencial", count: "preferential" },
    ],
  },
  {
    title: "Sistema",
    items: [{ href: "/admin/datos", label: "Datos de prueba" }],
  },
];

function CountBadge({ n, urgent }: { n: number; urgent?: boolean }) {
  if (n <= 0) return null;
  return (
    <span
      className={cn(
        "min-w-6 rounded-full px-2 py-0.5 text-center text-xs font-semibold",
        urgent
          ? "bg-primary text-primary-foreground"
          : "bg-neon-soft text-neon",
      )}
    >
      {n}
    </span>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { counts } = useAdminData();

  return (
    <main className="flex-1 bg-background">
      <DashboardNav />
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-6 sm:px-8 lg:flex-row lg:gap-10 lg:py-10">
        <nav
          aria-label="Secciones del panel admin"
          className="lg:w-56 lg:shrink-0"
        >
          <p className="hidden px-3 pb-4 font-heading text-lg font-semibold text-foreground lg:block">
            Ops Musas
          </p>
          <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-5 lg:overflow-visible lg:pb-0">
            {GROUPS.map((g, gi) => (
              <div
                key={g.title ?? gi}
                className="flex shrink-0 gap-2 lg:flex-col lg:gap-0.5"
              >
                {g.title ? (
                  <p className="hidden px-3 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:block">
                    {g.title}
                  </p>
                ) : null}
                {g.items.map((item) => {
                  const active =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);
                  const n = item.count ? counts[item.count] : 0;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-10 items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3 text-sm transition-colors",
                        active
                          ? "bg-primary font-semibold text-primary-foreground"
                          : "border border-border text-foreground hover:bg-accent lg:border-transparent",
                      )}
                    >
                      {item.label}
                      {active ? null : <CountBadge n={n} urgent={item.urgent} />}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        </nav>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </main>
  );
}

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground">
      {children}
    </p>
  );
}
