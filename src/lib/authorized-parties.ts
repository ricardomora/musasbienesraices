/**
 * Orígenes desde los que Clerk acepta la sesión en las rutas API que la
 * validan a mano (/api/uploadthing, /api/me/sync).
 */
export function authorizedParties(): string[] {
  const parties = new Set([
    "http://127.0.0.1:4321",
    "http://localhost:4321",
    "http://0.0.0.0:4321",
    // Dominio principal…
    "https://www.musasre.com",
    "https://musasre.com",
    // …y el anterior, que sigue abriendo el sitio.
    "https://www.musasbienesraices.com",
    "https://musasbienesraices.com",
  ]);
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (site) parties.add(site);

  // Solo en desarrollo: el teléfono en la misma wifi entra por la IP del Mac.
  const lanHost = process.env.DEV_LAN_HOST?.trim();
  if (lanHost && process.env.NODE_ENV !== "production") {
    parties.add(`http://${lanHost}:4321`);
  }

  // Solo en previews de Vercel (nunca en producción): la URL de este
  // deployment y la URL fija de su rama (*.vercel.app del proyecto).
  if (process.env.VERCEL_ENV === "preview") {
    for (const host of [
      process.env.VERCEL_URL,
      process.env.VERCEL_BRANCH_URL,
    ]) {
      const h = host?.trim();
      if (h && h.endsWith(".vercel.app")) parties.add(`https://${h}`);
    }
  }
  return [...parties];
}
