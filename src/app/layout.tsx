import type { Metadata } from "next";
import { Suspense } from "react";
import { Bricolage_Grotesque, Figtree, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import { UploadThingSSR } from "@/components/system/uploadthing-ssr";
import { DEFAULT_SHARE_IMAGE, siteUrl } from "@/lib/share-metadata";
import "./musas.css";

/** Clerk/Convex in Providers read request runtime; defer Instant Navigation validation until auth is fully Cache-Components shaped. */
export const instant = false;

/** Tipografías de la marca en todo el sitio: Bricolage (titulares) y Figtree (texto). */
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Musas Bienes Raíces",
    template: "%s · Musas",
  },
  description:
    "Musas: compra y venta de inmuebles en Venezuela con precios claros en USD. Claridad, control y trato justo.",
  openGraph: {
    title: "Musas Bienes Raíces",
    description:
      "Encuentra y publica propiedades en venta en Venezuela — precios en USD.",
    locale: "es_VE",
    type: "website",
    siteName: "Musas Bienes Raíces",
    images: [{ url: DEFAULT_SHARE_IMAGE, alt: "Musas Bienes Raíces" }],
  },
  twitter: { card: "summary_large_image" },
};

const themeBootScript = `(function(){try{var k='musas.theme';var t=localStorage.getItem(k);if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}var r=document.documentElement;r.classList.toggle('dark',t==='dark');r.style.colorScheme=t;r.dataset.theme=t;}catch(e){document.documentElement.classList.add('dark');}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${bricolage.variable} ${figtree.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="flex min-h-full flex-col atmosphere">
        <Suspense fallback={null}>
          <UploadThingSSR />
        </Suspense>
        {/* Providers must not sit in Suspense — gated routes prerender useAuth
            and need a stable ClerkProvider ancestor at build time. */}
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
