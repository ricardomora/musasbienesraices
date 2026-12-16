import { Suspense } from "react";
import type { Metadata } from "next";
import { SearchApp } from "@/components/search/search-app";

export const metadata: Metadata = {
  title: "Buscar inmuebles",
  description:
    "Busca inmuebles en venta y alquiler en Venezuela: filtra por zona, tipo, precio, habitaciones, baños y área.",
};

/** Búsqueda cliente/Convex con filtros en la URL; sin validación Instant. */
export const instant = false;

export default function BuscarPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[50vh] flex-1 items-center justify-center bg-background text-muted-foreground">
          Cargando búsqueda…
        </main>
      }
    >
      <SearchApp />
    </Suspense>
  );
}
