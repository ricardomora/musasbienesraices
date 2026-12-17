"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { BACKEND_CONFIGURED } from "@/lib/backend";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; exact?: boolean };

const ITEMS: Item[] = [
  { href: "/dashboard", label: "Resumen", exact: true },
  { href: "/dashboard/inmuebles", label: "Mis inmuebles" },
  { href: "/dashboard/mensajes", label: "Preguntas" },
  { href: "/dashboard/favoritos", label: "Favoritos" },
  { href: "/dashboard/notificaciones", label: "Notificaciones" },
  { href: "/dashboard/perfil", label: "Mi perfil público" },
  { href: "/dashboard/cuenta", label: "Cuenta y Plan Agente" },
];

/** Mi panel: menú lateral (fila deslizable en el celular) + contenido. */
export function UserShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const summary = useQuery(
    api.dashboard.mySummary,
    BACKEND_CONFIGURED ? {} : "skip",
  );
  const unread = useQuery(
    api.notifications.unreadCount,
    BACKEND_CONFIGURED ? {} : "skip",
  );

  const badge: Record<string, number> = {
    "/dashboard/mensajes": summary?.unanswered.count ?? 0,
    "/dashboard/notificaciones": unread ?? 0,
  };

  return (
    <main className="flex-1 bg-background">
      <DashboardNav />
      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
        <nav
          aria-label="Secciones de mi panel"
          className="px-5 pt-5 sm:px-8 lg:w-60 lg:shrink-0 lg:py-10 lg:pr-0"
        >
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-0.5 lg:overflow-visible">
            {ITEMS.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
              const n = badge[item.href] ?? 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-10 shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3 text-sm transition-colors",
                    active
                      ? "bg-primary font-semibold text-primary-foreground"
                      : "border border-border text-foreground hover:bg-accent lg:border-transparent",
                  )}
                >
                  {item.label}
                  {!active && n > 0 ? (
                    <span className="min-w-6 rounded-full bg-primary px-2 py-0.5 text-center text-xs font-semibold text-primary-foreground">
                      {n}
                    </span>
                  ) : null}
                </Link>
              );
            })}
            <Link
              href="/publicar"
              className="flex min-h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-neon px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 lg:mt-5"
            >
              <Plus className="size-4" aria-hidden />
              Publicar inmueble
            </Link>
          </div>
        </nav>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </main>
  );
}
