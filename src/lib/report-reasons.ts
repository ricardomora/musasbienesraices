export const REPORT_REASONS = [
  { id: "precio_no_real", label: "El precio no es real" },
  { id: "precio_sospechoso", label: "Precio sospechoso" },
  { id: "fotos_falsas", label: "Fotos que no cuadran" },
  { id: "no_existe", label: "El inmueble no existe" },
  { id: "estafa", label: "Posible estafa" },
  { id: "otro", label: "Otro" },
] as const;

export type ReportReasonId = (typeof REPORT_REASONS)[number]["id"];

/** Etiqueta para el admin (incluye motivos que no elige el comprador). */
export function reportReasonLabel(id: string): string {
  if (id === "claim_duplicate") return "Reclamo: dice que el inmueble es suyo";
  return REPORT_REASONS.find((r) => r.id === id)?.label ?? id;
}
