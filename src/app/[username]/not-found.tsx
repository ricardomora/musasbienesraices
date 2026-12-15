import Link from "next/link";

export default function ProfileNotFound() {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center px-5 py-20 text-center">
      <p className="text-sm tracking-[0.2em] text-muted-foreground uppercase">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-foreground">
        Esta página no existe
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Revisa el enlace o busca inmuebles desde el inicio.
      </p>
      <Link href="/" className="mt-6 text-sm text-neon hover:underline">
        Volver al inicio
      </Link>
    </main>
  );
}
