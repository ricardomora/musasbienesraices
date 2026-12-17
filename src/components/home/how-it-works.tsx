import Link from "next/link";
import { MusasLogo } from "@/components/brand/musas-logo";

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
              <MusasLogo className="h-7 w-auto text-neon" />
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p>© 2026 Musas</p>
              <div className="flex gap-5">
                <Link href="/terminos" className="hover:text-neon">
                  Términos
                </Link>
                <Link href="/privacidad" className="hover:text-neon">
                  Privacidad
                </Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
