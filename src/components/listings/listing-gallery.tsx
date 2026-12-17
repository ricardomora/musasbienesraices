"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { ListingImage } from "@/components/listings/listing-image";
import { cn } from "@/lib/utils";

type ListingGalleryProps = {
  images: string[];
  alt: string;
  /** Sello sobre la foto (Revisado por Musas, etc.). */
  overlay?: React.ReactNode;
};

/**
 * Galería de la ficha.
 * Escritorio: mosaico (1 foto grande + 4) y botón "Ver las N fotos".
 * Móvil: carrusel deslizable con contador. Ambos abren un visor a pantalla completa.
 */
export function ListingGallery({ images, alt, overlay }: ListingGalleryProps) {
  const photos = images.length > 0 ? images : ["/villa-dusk.png"];
  const [viewer, setViewer] = useState<number | null>(null);
  const [mobileIndex, setMobileIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  const onScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setMobileIndex(Math.round(el.scrollLeft / el.clientWidth));
  }, []);

  const thumbs = photos.slice(1, 5);
  const count = photos.length;

  return (
    <>
      {/* Móvil: carrusel a todo el ancho */}
      <div className="relative -mx-5 sm:-mx-8 md:hidden">
        <div
          ref={trackRef}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {photos.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setViewer(i)}
              className="relative aspect-[4/3] w-full shrink-0 snap-center bg-muted/40"
              aria-label={`Ver foto ${i + 1} de ${count}`}
            >
              <ListingImage
                src={src}
                alt={i === 0 ? alt : ""}
                sizes="100vw"
                preload={i === 0}
              />
            </button>
          ))}
        </div>
        {overlay ? (
          <div className="pointer-events-none absolute left-4 top-4">{overlay}</div>
        ) : null}
        {count > 1 ? (
          <span className="pointer-events-none absolute bottom-3 right-4 rounded-full bg-[#340e15]/75 px-2.5 py-1 text-xs font-medium text-[#f3e5c5] backdrop-blur-sm">
            {mobileIndex + 1} / {count}
          </span>
        ) : null}
      </div>

      {/* Escritorio: mosaico */}
      <div
        className={cn(
          "relative hidden gap-2 overflow-hidden rounded-3xl md:grid",
          thumbs.length >= 4
            ? "h-[min(62vh,520px)] grid-cols-4 grid-rows-2"
            : thumbs.length > 0
              ? "h-[min(62vh,520px)] grid-cols-3 grid-rows-2"
              : "h-[min(62vh,520px)] grid-cols-1",
        )}
      >
        <button
          type="button"
          onClick={() => setViewer(0)}
          className={cn(
            "group relative overflow-hidden bg-muted/40",
            thumbs.length >= 4
              ? "col-span-2 row-span-2"
              : thumbs.length > 0
                ? "col-span-2 row-span-2"
                : "",
          )}
          aria-label="Ver foto principal"
        >
          <ListingImage
            src={photos[0]}
            alt={alt}
            sizes="(max-width: 1280px) 60vw, 760px"
            preload
            className="transition-transform duration-500 group-hover:scale-[1.02]"
          />
        </button>
        {thumbs.map((src, i) => (
          <button
            key={`${src}-${i}`}
            type="button"
            onClick={() => setViewer(i + 1)}
            className={cn(
              "group relative overflow-hidden bg-muted/40",
              thumbs.length < 4 && thumbs.length === 1 ? "row-span-2" : "",
              thumbs.length === 3 && i === 2 ? "hidden" : "",
            )}
            aria-label={`Ver foto ${i + 2} de ${count}`}
          >
            <ListingImage
              src={src}
              alt=""
              sizes="(max-width: 1280px) 25vw, 320px"
              className="transition-transform duration-500 group-hover:scale-[1.04]"
            />
          </button>
        ))}
        {overlay ? (
          <div className="pointer-events-none absolute left-4 top-4">{overlay}</div>
        ) : null}
        {count > 1 ? (
          <button
            type="button"
            onClick={() => setViewer(0)}
            className="interactive-surface absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full border border-[#340e15]/10 bg-white/95 px-4 py-2 text-sm font-medium text-[#340e15] shadow-md hover:bg-white"
          >
            <Images className="size-4" aria-hidden />
            Ver las {count} fotos
          </button>
        ) : null}
      </div>

      {viewer !== null ? (
        <PhotoViewer
          photos={photos}
          start={viewer}
          alt={alt}
          onClose={() => setViewer(null)}
        />
      ) : null}
    </>
  );
}

function PhotoViewer({
  photos,
  start,
  alt,
  onClose,
}: {
  photos: string[];
  start: number;
  alt: string;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(start);
  const count = photos.length;
  const go = useCallback(
    (delta: number) => setIndex((i) => (i + delta + count) % count),
    [count],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [go, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Fotos del inmueble"
      className="fixed inset-0 z-[60] flex flex-col bg-[#160709]/97 text-[#f3e5c5]"
    >
      <div className="flex items-center justify-between px-5 py-4">
        <span className="text-sm text-[#f3e5c5]/80">
          {index + 1} / {count}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="interactive-surface inline-flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          aria-label="Cerrar"
        >
          <X className="size-5" />
        </button>
      </div>
      <div className="relative min-h-0 flex-1">
        <ListingImage
          key={photos[index]}
          src={photos[index]}
          alt={index === 0 ? alt : ""}
          sizes="100vw"
          fit="contain"
          preload
        />
        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="interactive-surface absolute left-3 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:left-6"
              aria-label="Foto anterior"
            >
              <ChevronLeft className="size-6" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="interactive-surface absolute right-3 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:right-6"
              aria-label="Foto siguiente"
            >
              <ChevronRight className="size-6" />
            </button>
          </>
        ) : null}
      </div>
      {count > 1 ? (
        <ul className="flex justify-center gap-2 overflow-x-auto px-5 py-4">
          {photos.map((src, i) => (
            <li key={`${src}-${i}`}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                className={cn(
                  "relative block h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2",
                  i === index
                    ? "border-[#f3e5c5]"
                    : "border-transparent opacity-60 hover:opacity-100",
                )}
                aria-label={`Foto ${i + 1}`}
              >
                <ListingImage src={src} alt="" sizes="80px" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
