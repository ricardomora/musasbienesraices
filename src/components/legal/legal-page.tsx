import Link from "next/link";
import { AppChrome } from "@/components/system/app-chrome";

export const LEGAL_UPDATED = "17 de diciembre de 2026";

export type LegalSection = { title: string; body: React.ReactNode };

export function LegalPage({
  title,
  intro,
  sections,
}: {
  title: string;
  intro: React.ReactNode;
  sections: LegalSection[];
}) {
  return (
    <AppChrome>
      <main className="mx-auto max-w-3xl flex-1 space-y-8 px-5 py-12 sm:px-8">
        <header className="space-y-3">
          <h1 className="text-3xl font-semibold text-foreground">{title}</h1>
          <p className="text-sm text-muted-foreground">
            Última actualización: {LEGAL_UPDATED}
          </p>
          <div className="text-muted-foreground">{intro}</div>
        </header>
        {sections.map((s, i) => (
          <section key={s.title} className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            <h2 className="text-lg font-semibold text-foreground">
              {i + 1}. {s.title}
            </h2>
            {s.body}
          </section>
        ))}
        <nav className="flex gap-5 border-t border-border pt-6 text-sm">
          <Link href="/terminos" className="text-neon hover:underline">Términos de uso</Link>
          <Link href="/privacidad" className="text-neon hover:underline">Privacidad</Link>
          <Link href="/ayuda" className="text-neon hover:underline">Ayuda</Link>
        </nav>
      </main>
    </AppChrome>
  );
}
