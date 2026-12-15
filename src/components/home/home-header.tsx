"use client";

import Link from "next/link";
import { useState } from "react";
import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import { LayoutDashboard, Menu, Plus, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";

type HomeHeaderProps = {
  favoriteCount: number;
  onShowFavorites?: () => void;
  onPublish?: () => void;
};

const NAV = [
  { label: "Buscar", href: "#inmuebles" },
  { label: "Musas", href: "#musas" },
  { label: "Servicios", href: "/preferencial" },
  { label: "Asesores", href: "/suscripciones" },
] as const;

/** Header del home (Araguaney): fondo blanco, logo, menú y "Publicar". */
export function HomeHeader({ onPublish }: HomeHeaderProps) {
  const { isLoaded, isSignedIn } = useAuth();
  const [open, setOpen] = useState(false);

  const publishButton = (
    <button
      type="button"
      onClick={onPublish}
      className="inline-flex h-10 items-center rounded-full border-2 border-[color:var(--avila)] px-4 text-sm font-semibold text-[color:var(--avila)] hover:bg-[color:var(--sage)] dark:border-[color:var(--araguaney)] dark:text-[color:var(--araguaney)] dark:hover:bg-white/5"
    >
      Publicar
    </button>
  );

  return (
    <header className="relative z-30 border-b border-border bg-background">
      <div className="mx-auto flex max-w-[96rem] items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-12 xl:px-16">
        <Link
          href="/"
          className="font-[family-name:var(--font-bricolage)] text-2xl font-bold tracking-tight text-foreground"
        >
          musas<span className="text-[color:var(--araguaney)]">.</span>
        </Link>

        <nav className="hidden items-center gap-7 text-[15px] text-foreground md:flex" aria-label="Principal">
          {NAV.map((item) =>
            item.href.startsWith("#") ? (
              <a key={item.label} href={item.href} className="hover:underline underline-offset-4">
                {item.label}
              </a>
            ) : (
              <Link key={item.label} href={item.href} className="hover:underline underline-offset-4">
                {item.label}
              </Link>
            ),
          )}
          {!isSignedIn ? (
            <SignInButton mode="modal">
              <button type="button" className="hover:underline underline-offset-4">
                Entrar
              </button>
            </SignInButton>
          ) : null}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <ThemeToggle compact className="hidden md:inline-flex" />
          {isLoaded && isSignedIn ? (
            <>
              <Link
                href="/dashboard/inmuebles"
                className="hidden h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-foreground hover:bg-[color:var(--sage)] md:inline-flex dark:hover:bg-white/5"
              >
                <LayoutDashboard className="size-4" aria-hidden />
                Mi panel
              </Link>
              <UserButton appearance={{ elements: { avatarBox: "size-8" } }}>
                <UserButton.MenuItems>
                  <UserButton.Link
                    label="Mis inmuebles"
                    href="/dashboard/inmuebles"
                    labelIcon={<LayoutDashboard className="size-4" />}
                  />
                  <UserButton.Link
                    label="Publicar un inmueble"
                    href="/publicar"
                    labelIcon={<Plus className="size-4" />}
                  />
                </UserButton.MenuItems>
              </UserButton>
            </>
          ) : null}
          {publishButton}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            className="inline-flex size-10 items-center justify-center rounded-full text-foreground hover:bg-[color:var(--sage)] md:hidden dark:hover:bg-white/5"
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>

      {open ? (
        <nav
          id="menu-movil"
          aria-label="Menú"
          className="border-t border-border px-5 py-3 md:hidden"
        >
          <ul className="flex flex-col text-base text-foreground">
            {NAV.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block py-2.5"
                >
                  {item.label}
                </a>
              </li>
            ))}
            {!isSignedIn ? (
              <li>
                <SignInButton mode="modal">
                  <button type="button" className="block w-full py-2.5 text-left">
                    Entrar
                  </button>
                </SignInButton>
              </li>
            ) : (
              <li>
                <Link href="/dashboard/inmuebles" className="block py-2.5">
                  Mi panel
                </Link>
              </li>
            )}
            <li className="flex items-center justify-between py-2.5">
              <span>Tema</span>
              <ThemeToggle compact />
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
