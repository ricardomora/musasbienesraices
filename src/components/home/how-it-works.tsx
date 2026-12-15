import Link from "next/link";
import { Home } from "lucide-react";

type HowItWorksProps = {
  onPublish?: () => void;
  productLive?: boolean;
};

/** Pie del home. Las secciones de ayuda y asesores viven en home-sections.tsx. */
export function HowItWorks({}: HowItWorksProps = {}) {
  return (
    <>
      <footer className="border-t border-border bg-card py-10">
        <div className="mx-auto flex w-full max-w-[96rem] flex-col gap-6 px-5 text-sm text-muted-foreground sm:px-8 lg:px-12 xl:px-16">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex items-center gap-2 text-foreground">
              <span className="inline-flex size-7 items-center justify-center rounded-full border border-neon/40 text-neon">
                <Home className="size-3.5" aria-hidden />
              </span>
              <span className="font-semibold">
                musas<span className="text-neon">.</span>
              </span>
            </div>
            <nav className="flex flex-wrap gap-x-5 gap-y-2">
              <Link href="/buscar" className="hover:text-neon">
                Buscar
              </Link>
              <Link href="/mapa" className="hover:text-neon">
                Mapa
              </Link>
              <Link href="/#ayuda" className="hover:text-neon">
                Una Musa
              </Link>
              <Link href="/preferencial" className="hover:text-neon">
                Preferencial
              </Link>
              <Link href="/suscripciones" className="hover:text-neon">
                Realtors
              </Link>
              <Link href="/ayuda" className="hover:text-neon">
                Ayuda
              </Link>
            </nav>
          </div>
          <div className="border-t border-border pt-4">
            <p>© 2026 Musas</p>
          </div>
        </div>
      </footer>
    </>
  );
}
