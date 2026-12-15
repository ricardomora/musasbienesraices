"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

type ListingImageProps = {
  src: string;
  alt: string;
  /** Media query sizes so Next serves the smallest file that fits. */
  sizes: string;
  /** Only for the first visible photo (LCP): preloads it in <head>. */
  preload?: boolean;
  fit?: "cover" | "contain";
  className?: string;
};

/**
 * Listing photo for visitors: optimized + resized by Next (UploadThing hosts are
 * allowed in next.config remotePatterns), with a shimmer while it loads and a
 * fade-in once ready, so the space never looks frozen or empty.
 * Must be placed inside a positioned box with its own size (uses `fill`).
 */
export function ListingImage({
  src,
  alt,
  sizes,
  preload = false,
  fit = "cover",
  className,
}: ListingImageProps) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const loaded = loadedSrc === src;

  return (
    <>
      <span
        aria-hidden
        className={cn(
          "listing-image-shimmer pointer-events-none absolute inset-0 transition-opacity duration-300",
          loaded ? "opacity-0" : "opacity-100",
        )}
      />
      <Image
        key={src}
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        preload={preload}
        onLoad={() => setLoadedSrc(src)}
        className={cn(
          "transition-opacity duration-500 ease-out",
          fit === "cover" ? "object-cover" : "object-contain",
          loaded ? "opacity-100" : "opacity-0",
          className,
        )}
      />
    </>
  );
}
