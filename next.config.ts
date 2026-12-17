import type { NextConfig } from "next";

// Solo desarrollo: IP del Mac en la red local (p. ej. 192.168.1.20) para abrir
// el servidor de `npm run dev:lan` desde un teléfono en la misma wifi.
const devLanHost = process.env.DEV_LAN_HOST?.trim();

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "127.0.0.1",
    "localhost",
    ...(devLanHost ? [devLanHost] : []),
  ],
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Next 16 requires an allowlist; keep 75 (default) + 100 for hero media.
    qualities: [75, 100],
    remotePatterns: [
      { protocol: "https", hostname: "utfs.io", pathname: "/**" },
      { protocol: "https", hostname: "*.utfs.io", pathname: "/**" },
      { protocol: "https", hostname: "ufs.sh", pathname: "/**" },
      // UploadThing v7 serves files on app subdomains, e.g. y3jddja7qb.ufs.sh
      { protocol: "https", hostname: "*.ufs.sh", pathname: "/**" },
      { protocol: "https", hostname: "uploadthing.com", pathname: "/**" },
      { protocol: "https", hostname: "*.uploadthing.com", pathname: "/**" },
    ],
  },
  async redirects() {
    // La landing vieja de "acceso anticipado" ya no existe: los links que
    // queden circulando llevan al home.
    return [{ source: "/landing", destination: "/", permanent: true }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
