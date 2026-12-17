"use client";

import { Fragment, type ReactNode } from "react";
import {
  Armchair,
  BedDouble,
  Building2,
  Check,
  CookingPot,
  ImagePlus,
  Star,
  Trash2,
} from "lucide-react";
import { ListingImage } from "@/components/listings/listing-image";
import { LocationPickerLazy } from "@/components/explore/location-picker-lazy";
import { SectorAutocomplete } from "@/components/sell/sector-autocomplete";
import { ListingImageUploadButton } from "@/components/sell/listing-image-upload-button";
import { CITIES } from "@/data/cities";
import type { LatLng } from "@/data/geo";
import {
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  showsBedsBaths,
  showsConstructionM2,
  showsLotM2,
  type PropertyType,
} from "@/lib/property-types";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Datos del formulario (publicar y editar comparten la misma forma)   */
/* ------------------------------------------------------------------ */

export const EMPTY_LISTING_FORM = {
  title: "",
  type: "apartamentos" as PropertyType,
  operationType: "venta" as "venta" | "alquiler",
  cityId: "caracas",
  neighborhood: "",
  priceUsd: "",
  administrationUsd: "",
  // Vacíos: el "3"/"2" que se ve es solo placeholder. Con un valor real por
  // defecto, al tocar el campo y escribir "1" quedaba "21".
  beds: "",
  baths: "",
  areaM2: "",
  lotM2: "",
  description: "",
  features: "",
  contactWhatsapp: "",
  showWhatsapp: false,
  contactInstagram: "",
  showInstagram: false,
  /** La persona ya tocó el contacto: no lo rellenamos con los datos de la cuenta. */
  contactTouched: false,
  lat: null as number | null,
  lng: null as number | null,
  images: [] as string[],
};

export type ListingFormValues = typeof EMPTY_LISTING_FORM;
export type ListingFormErrors = Partial<
  Record<keyof ListingFormValues, string>
>;
export type SetListingForm = (patch: Partial<ListingFormValues>) => void;

const MIN_DESCRIPTION = 40;

export function validateBasics(f: ListingFormValues): ListingFormErrors {
  const e: ListingFormErrors = {};
  if (f.title.trim().length < 3) e.title = "Ponle un título a tu inmueble";
  return e;
}

export function validateLocation(f: ListingFormValues): ListingFormErrors {
  const e: ListingFormErrors = {};
  if (!f.neighborhood.trim())
    e.neighborhood = "Indica la urbanización o el sector";
  if (
    f.lat == null ||
    f.lng == null ||
    !Number.isFinite(f.lat) ||
    !Number.isFinite(f.lng)
  ) {
    e.lat = "Marca la ubicación en el mapa";
  }
  return e;
}

export function validateDetails(f: ListingFormValues): ListingFormErrors {
  const e: ListingFormErrors = {};
  if (!Number(f.priceUsd)) {
    e.priceUsd =
      f.operationType === "alquiler"
        ? "Indica la renta mensual"
        : "Indica el precio de venta";
  }
  // En "Otro" las habitaciones y baños son opcionales.
  if (showsBedsBaths(f.type) && f.type !== "otros") {
    if (f.beds.trim() === "") e.beds = "Pon 0 si no tiene";
    if (f.baths.trim() === "") e.baths = "Pon 0 si no tiene";
  }
  if (showsConstructionM2(f.type) && !(Number(f.areaM2) > 0)) {
    e.areaM2 = "Indica los m² de construcción";
  }
  if (f.type === "terrenos" && !(Number(f.lotM2) > 0))
    e.lotM2 = "Indica los m² de terreno";
  if (f.description.trim().length < MIN_DESCRIPTION) {
    e.description = `Escribe al menos ${MIN_DESCRIPTION} caracteres`;
  }
  return e;
}

export function validatePhotos(f: ListingFormValues): ListingFormErrors {
  return f.images.length < 1 ? { images: "Sube al menos una foto" } : {};
}

export function hasErrors(e: ListingFormErrors) {
  return Object.keys(e).length > 0;
}

/** Campos para `listings.updateListing` (sin id). */
export function listingPayload(f: ListingFormValues) {
  const construction = Number(f.areaM2) || 0;
  return {
    title: f.title.trim(),
    type: f.type,
    operationType: f.operationType,
    cityId: f.cityId,
    neighborhood: f.neighborhood.trim(),
    priceUsd: Number(f.priceUsd) || 0,
    administrationUsd: Number(f.administrationUsd) || 0,
    beds: showsBedsBaths(f.type) ? Number(f.beds) || 0 : 0,
    baths: showsBedsBaths(f.type) ? Number(f.baths) || 0 : 0,
    areaM2: showsConstructionM2(f.type) ? construction : 0,
    lotM2: showsLotM2(f.type) ? Number(f.lotM2) || 0 : undefined,
    description: f.description.trim(),
    features: f.features
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    contactWhatsapp: f.showWhatsapp ? f.contactWhatsapp.trim() : "",
    contactInstagram: f.showInstagram ? f.contactInstagram.trim() : "",
    ...(f.lat != null && f.lng != null ? { lat: f.lat, lng: f.lng } : {}),
    images: f.images,
    alt: f.title.trim(),
  };
}

/* ------------------------------------------------------------------ */
/* Piezas de UI                                                        */
/* ------------------------------------------------------------------ */

export const inputClass =
  "w-full rounded-xl border bg-background px-4 py-3 text-[15px] text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10";

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block space-y-1.5 text-sm", className)}>
      <span className="font-medium text-foreground">{label}</span>
      {children}
      {error ? (
        <span
          className="block text-xs font-medium text-destructive"
          role="alert"
        >
          {error}
        </span>
      ) : hint ? (
        <span className="block text-xs text-muted-foreground">{hint}</span>
      ) : null}
    </label>
  );
}

function errorBorder(error?: string) {
  return error ? "border-destructive" : "border-border";
}

function ChoicePills<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-pressed={value === id}
          className={cn(
            "interactive-surface inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition",
            value === id
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-foreground hover:border-primary/40",
          )}
        >
          {value === id ? <Check className="size-4" aria-hidden /> : null}
          {label}
        </button>
      ))}
    </div>
  );
}

/* --------------------------- Stepper ------------------------------ */

export const PUBLISH_STEPS = [
  "Lo básico",
  "Dónde está",
  "Cómo es",
  "Fotos",
  "Publicar",
] as const;

/**
 * Pasos visibles del asistente: en escritorio, todos con su nombre; en móvil,
 * "Paso N de 5" con una barra. Se puede volver a un paso ya hecho.
 */
export function Stepper({
  steps,
  current,
  maxReached,
  onGo,
}: {
  steps: readonly string[];
  current: number;
  maxReached: number;
  onGo: (step: number) => void;
}) {
  const total = steps.length;
  return (
    <nav aria-label="Pasos para publicar">
      {/* Móvil */}
      <div className="sm:hidden">
        <div className="flex items-baseline justify-between text-sm">
          <p className="font-semibold text-foreground">
            Paso {current} de {total} · {steps[current - 1]}
          </p>
          <p className="text-xs text-muted-foreground">
            {total - current === 0
              ? "Último paso"
              : `Faltan ${total - current}`}
          </p>
        </div>
        <div className="mt-2.5 flex gap-1.5" aria-hidden>
          {steps.map((s, i) => (
            <span
              key={s}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors",
                i + 1 <= current ? "bg-primary" : "bg-border",
              )}
            />
          ))}
        </div>
      </div>

      {/* Escritorio */}
      <ol className="hidden items-center sm:flex">
        {steps.map((label, i) => {
          const n = i + 1;
          const done = n < current;
          const isCurrent = n === current;
          const reachable = n <= maxReached && !isCurrent;
          return (
            <Fragment key={label}>
              {i > 0 ? (
                <li
                  aria-hidden
                  className={cn(
                    "mx-2 h-0.5 min-w-4 flex-1 rounded-full",
                    n <= current ? "bg-primary" : "bg-border",
                  )}
                />
              ) : null}
              <li>
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => onGo(n)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={cn(
                    "group flex items-center gap-2.5 rounded-full py-1 pr-1 text-sm",
                    reachable ? "cursor-pointer" : "cursor-default",
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition",
                      isCurrent
                        ? "bg-primary text-primary-foreground ring-4 ring-primary/15"
                        : done
                          ? "bg-primary/90 text-primary-foreground"
                          : "border-2 border-border text-muted-foreground",
                    )}
                  >
                    {done ? (
                      <Check className="size-4 stroke-[3]" aria-hidden />
                    ) : (
                      n
                    )}
                  </span>
                  <span
                    className={cn(
                      "whitespace-nowrap",
                      isCurrent
                        ? "font-semibold text-foreground"
                        : done
                          ? "text-foreground group-hover:text-primary"
                          : "text-muted-foreground",
                    )}
                  >
                    {label}
                  </span>
                </button>
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

/* --------------------------- Secciones ---------------------------- */

type SectionProps = {
  form: ListingFormValues;
  set: SetListingForm;
  errors: ListingFormErrors;
};

export function BasicsFields({ form, set, errors }: SectionProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-2 text-sm">
        <p className="font-medium text-foreground">¿Qué quieres hacer?</p>
        <ChoicePills
          value={form.operationType}
          options={[
            ["venta", "Vender"],
            ["alquiler", "Alquilar"],
          ]}
          onChange={(operationType) => set({ operationType })}
        />
      </div>
      <div className="space-y-2 text-sm">
        <p className="font-medium text-foreground">Tipo de inmueble</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PROPERTY_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => set({ type: t })}
              aria-pressed={form.type === t}
              className={cn(
                "interactive-surface rounded-xl border px-3 py-3 text-left text-sm font-medium transition",
                form.type === t
                  ? "border-primary bg-primary/8 text-primary ring-2 ring-primary/20"
                  : "border-border bg-card text-foreground hover:border-primary/40",
              )}
            >
              {PROPERTY_TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      </div>
      <Field
        label="Título"
        error={errors.title}
        hint="Corto y claro: tipo de inmueble y zona."
      >
        <input
          value={form.title}
          onChange={(e) => set({ title: e.target.value })}
          className={cn(inputClass, errorBorder(errors.title))}
          placeholder="Ej. Apartamento con vista en Altamira"
          maxLength={90}
        />
      </Field>
      <Field label="Ciudad">
        <select
          value={form.cityId}
          onChange={(e) =>
            set({ cityId: e.target.value, lat: null, lng: null })
          }
          className={cn(inputClass, "border-border pr-10")}
        >
          {CITIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}

export function LocationFields({
  form,
  set,
  errors,
  mapNonce,
  onRecenter,
}: SectionProps & { mapNonce: number; onRecenter: () => void }) {
  const hasPin = form.lat != null && form.lng != null;
  return (
    <div className="space-y-6">
      <Field
        label="Urbanización o sector"
        error={errors.neighborhood}
        hint="Escribe y elige una sugerencia: el mapa se mueve solo y pone el pin."
      >
        <SectorAutocomplete
          cityId={form.cityId}
          value={form.neighborhood}
          onChange={(neighborhood) => set({ neighborhood })}
          onSelectPlace={({ label, coords }) => {
            set({ neighborhood: label, lat: coords.lat, lng: coords.lng });
            onRecenter();
          }}
        />
      </Field>
      <div className="space-y-2 text-sm">
        <p className="font-medium text-foreground">Ubicación en el mapa</p>
        <p className="text-xs text-muted-foreground">
          Toca el mapa o arrastra el pin hasta el inmueble. Así aparece en la
          búsqueda por mapa.
        </p>
        <div
          className={cn(
            "overflow-hidden rounded-2xl",
            errors.lat && "ring-2 ring-destructive",
          )}
        >
          <LocationPickerLazy
            cityId={form.cityId}
            viewNonce={mapNonce}
            value={hasPin ? { lat: form.lat!, lng: form.lng! } : null}
            onChange={(coords: LatLng) =>
              set({ lat: coords.lat, lng: coords.lng })
            }
          />
        </div>
        {errors.lat ? (
          <p className="text-xs font-medium text-destructive" role="alert">
            {errors.lat}
          </p>
        ) : hasPin ? (
          <p className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300">
            <Check className="size-3.5" aria-hidden /> Pin listo
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">Aún no hay pin.</p>
        )}
      </div>
    </div>
  );
}

export function DetailsFields({ form, set, errors }: SectionProps) {
  const isRent = form.operationType === "alquiler";
  const digits = (v: string) => v.replace(/[^\d]/g, "");
  const descLen = form.description.trim().length;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={isRent ? "Renta mensual (USD)" : "Precio de venta (USD)"}
          error={errors.priceUsd}
        >
          <input
            value={form.priceUsd}
            onChange={(e) => set({ priceUsd: digits(e.target.value) })}
            inputMode="numeric"
            placeholder={isRent ? "1100" : "220000"}
            className={cn(inputClass, errorBorder(errors.priceUsd))}
          />
        </Field>
        <Field
          label="Condominio al mes (USD)"
          hint="Déjalo vacío si no aplica."
        >
          <input
            value={form.administrationUsd}
            onChange={(e) => set({ administrationUsd: digits(e.target.value) })}
            inputMode="numeric"
            placeholder="180"
            className={cn(inputClass, "border-border")}
          />
        </Field>
      </div>

      {showsBedsBaths(form.type) ? (
        <div className="grid grid-cols-2 gap-4">
          <Field label="Habitaciones" error={errors.beds} hint={form.type === "otros" ? "Opcional." : undefined}>
            <input
              value={form.beds}
              onChange={(e) => set({ beds: digits(e.target.value) })}
              inputMode="numeric"
              placeholder="3"
              className={cn(inputClass, errorBorder(errors.beds))}
            />
          </Field>
          <Field label="Baños" error={errors.baths} hint={form.type === "otros" ? "Opcional." : undefined}>
            <input
              value={form.baths}
              onChange={(e) => set({ baths: digits(e.target.value) })}
              inputMode="numeric"
              placeholder="2"
              className={cn(inputClass, errorBorder(errors.baths))}
            />
          </Field>
        </div>
      ) : null}

      {showsConstructionM2(form.type) || showsLotM2(form.type) ? (
        <div className="grid grid-cols-2 gap-4">
          {showsConstructionM2(form.type) ? (
            <Field label="m² de construcción" error={errors.areaM2}>
              <input
                value={form.areaM2}
                onChange={(e) => set({ areaM2: digits(e.target.value) })}
                inputMode="numeric"
                placeholder="145"
                className={cn(inputClass, errorBorder(errors.areaM2))}
              />
            </Field>
          ) : null}
          {showsLotM2(form.type) ? (
            <Field
              label="m² de terreno"
              error={errors.lotM2}
              hint={form.type === "terrenos" ? undefined : "Opcional."}
            >
              <input
                value={form.lotM2}
                onChange={(e) => set({ lotM2: digits(e.target.value) })}
                inputMode="numeric"
                placeholder={form.type === "terrenos" ? "500" : "250"}
                className={cn(inputClass, errorBorder(errors.lotM2))}
              />
            </Field>
          ) : null}
        </div>
      ) : null}

      <Field
        label="Descripción"
        error={errors.description}
        hint={
          <span className="flex justify-between gap-3">
            <span>
              Cuenta lo que no se ve en las fotos: luz, vista, puestos,
              vigilancia.
            </span>
            <span
              className={cn(
                descLen >= MIN_DESCRIPTION
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "",
              )}
            >
              {descLen}/{MIN_DESCRIPTION}
            </span>
          </span>
        }
      >
        <textarea
          value={form.description}
          onChange={(e) => set({ description: e.target.value })}
          rows={5}
          className={cn(inputClass, errorBorder(errors.description))}
          placeholder="Ej. Apartamento muy iluminado, con vista al Ávila, 2 puestos techados y planta eléctrica en el edificio."
        />
      </Field>

      <Field
        label="Lo que tiene"
        hint="Sepáralo con comas. Ej. Balcón, 2 puestos, vigilancia."
      >
        <input
          value={form.features}
          onChange={(e) => set({ features: e.target.value })}
          placeholder="Balcón, 2 puestos, vigilancia"
          className={cn(inputClass, "border-border")}
        />
      </Field>
    </div>
  );
}

const PHOTO_TIPS = [
  { icon: Building2, label: "Fachada" },
  { icon: Armchair, label: "Sala" },
  { icon: CookingPot, label: "Cocina" },
  { icon: BedDouble, label: "Habitación" },
] as const;

export function PhotosField({
  images,
  onChange,
  error,
}: {
  images: string[];
  onChange: (next: string[]) => void;
  error?: string;
}) {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-foreground">
          Las fotos que más funcionan
        </p>
        <ul className="mt-2 grid grid-cols-4 gap-2">
          {PHOTO_TIPS.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex flex-col items-center gap-1.5 rounded-xl bg-secondary px-2 py-3 text-center text-xs text-foreground"
            >
              <Icon className="size-5 text-primary" aria-hidden />
              {label}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">
          Con luz de día y el celular horizontal. Lo ideal son de 3 a 6 fotos.
        </p>
      </div>

      <div className={cn(error && "rounded-xl ring-2 ring-destructive")}>
        <ListingImageUploadButton
          currentCount={images.length}
          onUploaded={(urls) => onChange([...images, ...urls])}
        />
      </div>
      {error ? (
        <p className="text-xs font-medium text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {images.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((src, index) => (
            <li
              key={src}
              className="group relative overflow-hidden rounded-xl border border-border bg-muted/40"
            >
              <div className="relative aspect-[4/3] w-full">
                <ListingImage
                  src={src}
                  alt=""
                  sizes="(max-width: 640px) 50vw, 240px"
                />
              </div>
              {index === 0 ? (
                <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                  Portada
                </span>
              ) : null}
              <div className="absolute inset-x-0 bottom-0 flex gap-1 bg-gradient-to-t from-black/70 to-transparent p-2 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                {index !== 0 ? (
                  <button
                    type="button"
                    onClick={() =>
                      onChange([src, ...images.filter((u) => u !== src)])
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-white/15 px-2 py-1.5 text-[11px] text-white backdrop-blur hover:bg-white/25"
                  >
                    <Star className="size-3" aria-hidden />
                    Portada
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => onChange(images.filter((u) => u !== src))}
                  className="inline-flex items-center justify-center gap-1 rounded-full bg-red-500/85 px-2 py-1.5 text-[11px] text-white hover:bg-red-500"
                  aria-label="Quitar foto"
                >
                  <Trash2 className="size-3" aria-hidden />
                  Quitar
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-8 text-center text-sm text-muted-foreground">
          <ImagePlus className="size-6 text-primary" aria-hidden />
          Aún no hay fotos. La primera que subas será la portada.
        </div>
      )}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-border bg-card px-4 py-3.5">
      <span>
        <span className="block text-sm font-medium text-foreground">
          {label}
        </span>
        <span className="block text-xs text-muted-foreground">
          {description}
        </span>
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span className="h-6 w-11 rounded-full bg-border transition peer-checked:bg-primary peer-focus-visible:ring-4 peer-focus-visible:ring-primary/20" />
        <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

export function ContactFields({ form, set }: SectionProps) {
  return (
    <div className="space-y-3">
      <Toggle
        checked={form.showWhatsapp}
        onChange={(showWhatsapp) => set({ showWhatsapp, contactTouched: true })}
        label="Mostrar mi WhatsApp en la ficha"
        description="Te escriben directo. Si lo apagas, te contactan por preguntas en Musas."
      />
      {form.showWhatsapp ? (
        <Field label="WhatsApp" hint="Con código de país, ej. 58412…">
          <input
            value={form.contactWhatsapp}
            onChange={(e) =>
              set({ contactWhatsapp: e.target.value, contactTouched: true })
            }
            inputMode="tel"
            placeholder="58412xxxxxxx"
            className={cn(inputClass, "border-border")}
          />
        </Field>
      ) : null}
      <Toggle
        checked={form.showInstagram}
        onChange={(showInstagram) =>
          set({ showInstagram, contactTouched: true })
        }
        label="Mostrar mi Instagram en la ficha"
        description="Ideal si muestras tus inmuebles en redes."
      />
      {form.showInstagram ? (
        <Field label="Instagram">
          <input
            value={form.contactInstagram}
            onChange={(e) =>
              set({ contactInstagram: e.target.value, contactTouched: true })
            }
            placeholder="@tucuenta"
            className={cn(inputClass, "border-border")}
          />
        </Field>
      ) : null}
    </div>
  );
}
