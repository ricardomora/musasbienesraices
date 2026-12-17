/**
 * Vista previa al compartir (WhatsApp, Instagram, Facebook, X): URL base del
 * sitio y fotos a un tamaño que los previsualizadores aceptan.
 */

/** Dominio principal de Musas (musasbienesraices.com sigue abriendo el sitio). */
export const PRODUCTION_SITE = "https://www.musasre.com";

/** URL pública del sitio, sin barra final. */
export function siteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  // Previews de Vercel: su propia URL, para que las imágenes carguen.
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return PRODUCTION_SITE;
}

/** Imagen por defecto del sitio (home, páginas sin foto propia). */
export const DEFAULT_SHARE_IMAGE = "/home-hero-day.jpg";

/**
 * Foto subida (UploadThing, puede pesar varios MB) pasada por el optimizador de
 * Next a 1200 px: WhatsApp no muestra vista previa si la imagen es muy pesada.
 * Las rutas locales (/algo.jpg) se dejan tal cual.
 */
export function shareImageUrl(src: string | undefined | null): string {
  if (!src) return DEFAULT_SHARE_IMAGE;
  if (src.startsWith("/")) return src;
  // Solo los hosts permitidos en next.config (UploadThing) pasan por el
  // optimizador; otros (p. ej. la foto de Google vía Clerk) van directo.
  let host = "";
  try {
    host = new URL(src).hostname;
  } catch {
    return DEFAULT_SHARE_IMAGE;
  }
  const optimizable = /(^|\.)(utfs\.io|ufs\.sh|uploadthing\.com)$/.test(host);
  if (!optimizable) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=1200&q=75`;
}

/** Recorta un texto largo para la descripción de la vista previa. */
export function shareSnippet(text: string | undefined | null, max = 160): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}
