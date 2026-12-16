/** Formato de precios de Musas: "USD 80.000" (punto de miles, sin decimales). */

function groupThousands(amount: number): string {
  const n = Math.round(Math.abs(amount));
  const digits = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return amount < 0 ? `-${digits}` : digits;
}

/** 80000 → "USD 80.000". Igual en servidor y navegador (no depende de Intl). */
export function formatUsd(amount: number): string {
  return `USD ${groupThousands(amount)}`;
}

/** Precio de un inmueble: "USD 80.000" en venta, "USD 1.100/mes" en alquiler. */
export function formatPrice(amount: number, operation?: string | null): string {
  const base = formatUsd(amount);
  return operation === "alquiler" ? `${base}/mes` : base;
}
