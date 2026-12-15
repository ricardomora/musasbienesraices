"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2, Star } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { ListingImage } from "@/components/listings/listing-image";
import { CITIES } from "@/data/cities";
import type { LatLng } from "@/data/geo";
import { LocationPickerLazy } from "@/components/explore/location-picker-lazy";
import { SectorAutocomplete } from "@/components/sell/sector-autocomplete";
import { ListingImageUploadButton } from "@/components/sell/listing-image-upload-button";
import {
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  showsBedsBaths,
  showsConstructionM2,
  showsLotM2,
  type PropertyType,
} from "@/lib/property-types";

const EMPTY_FORM = {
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
  lat: null as number | null,
  lng: null as number | null,
  images: [] as string[],
};

type WizardForm = typeof EMPTY_FORM;

type SavedWizard = {
  step: number;
  listingId: Id<"listings"> | null;
  form: WizardForm;
  savedAt: number;
};

/** El asistente se guarda en el navegador para sobrevivir a una recarga. */
const STORAGE_PREFIX = "musas.publishWizard.v1:";
const STORAGE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 14;

function storageKey(userId: string | null | undefined): string | null {
  return userId ? `${STORAGE_PREFIX}${userId}` : null;
}

function readSavedWizard(key: string | null): SavedWizard | null {
  if (!key || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const saved = JSON.parse(raw) as SavedWizard;
    if (Date.now() - saved.savedAt > STORAGE_MAX_AGE_MS) return null;
    if (![1, 2, 3].includes(saved.step)) return null;
    return { ...saved, form: { ...EMPTY_FORM, ...saved.form } };
  } catch {
    return null;
  }
}

function clearSavedWizard(key: string | null) {
  if (!key) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** Hay algo que valga la pena recuperar (no solo el formulario vacío). */
function hasProgress(saved: SavedWizard | null): saved is SavedWizard {
  if (!saved) return false;
  return (
    saved.listingId !== null ||
    saved.form.title.trim() !== "" ||
    saved.form.images.length > 0
  );
}

export function PublishWizard() {
  const router = useRouter();
  const { userId } = useAuth();
  const key = storageKey(userId);
  const createDraft = useMutation(api.listings.createDraft);
  const updateListing = useMutation(api.listings.updateListing);
  const publishListing = useMutation(api.listings.publishListing);
  const claimDuplicate = useMutation(api.reports.claimDuplicate);
  const me = useQuery(api.users.me);

  // AuthGate solo monta el asistente en el cliente y con sesión, así que
  // userId ya está disponible en el primer render y se puede leer localStorage.
  const [restored] = useState(() => {
    const saved = readSavedWizard(key);
    return hasProgress(saved) ? saved : null;
  });
  const [step, setStep] = useState(restored?.step ?? 1);
  const [listingId, setListingId] = useState<Id<"listings"> | null>(
    restored?.listingId ?? null,
  );
  const [busy, setBusy] = useState(false);
  // §10.2: declaración obligatoria (propietario o exclusiva) al publicar.
  const [declared, setDeclared] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [mapNonce, setMapNonce] = useState(0);
  const [form, setForm] = useState<WizardForm>(restored?.form ?? EMPTY_FORM);
  const [showRestoredNotice, setShowRestoredNotice] = useState(
    restored !== null,
  );

  // Si el borrador guardado ya no existe o ya se publicó, no se sigue editando.
  const serverDraft = useQuery(
    api.listings.getMine,
    listingId ? { id: listingId } : "skip",
  );
  // §10.2: aviso de duplicado antes de publicar (el servidor lo vuelve a comprobar).
  const duplicate = useQuery(
    api.listings.checkDuplicate,
    step === 3 && listingId ? { id: listingId } : "skip",
  );
  const isAgent = me?.accountKind === "realtor";
  const representation = isAgent ? "exclusive_agent" : "owner";
  const declarationLabel = isAgent
    ? "Tengo la exclusiva autorizada por el propietario"
    : "Soy el propietario";

  const draftGone =
    listingId !== null &&
    serverDraft !== undefined &&
    (serverDraft === null || serverDraft.status !== "draft");

  useEffect(() => {
    if (!key) return;
    try {
      const value: SavedWizard = { step, listingId, form, savedAt: Date.now() };
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* almacenamiento lleno o bloqueado: el asistente sigue funcionando */
    }
  }, [key, step, listingId, form]);

  function startOver() {
    if (listingId && !draftGone) {
      toast.message("El borrador anterior sigue en Mis inmuebles");
    }
    clearSavedWizard(key);
    setStep(1);
    setListingId(null);
    setForm(EMPTY_FORM);
    setShowRestoredNotice(false);
    setMapNonce((n) => n + 1);
  }

  /** Guarda las fotos en el borrador al momento, para no perderlas al recargar. */
  function persistImages(images: string[]) {
    if (!listingId || draftGone) return;
    updateListing({ id: listingId, images }).catch(() => {
      toast.error("No se pudieron guardar las fotos en el borrador");
    });
  }

  function updateImages(next: (prev: string[]) => string[]) {
    const images = next(form.images);
    setForm((prev) => ({ ...prev, images }));
    persistImages(images);
  }

  async function ensureDraft() {
    if (listingId) return listingId;
    const id = await createDraft({
      title: form.title.trim() || "Borrador Musas",
      type: form.type,
      operationType: form.operationType,
      cityId: form.cityId,
    });
    setListingId(id);
    return id;
  }

  async function saveDetails() {
    if (!form.neighborhood.trim()) {
      toast.error("Indica urbanización / sector (ej. Altamira)");
      return;
    }
    if (form.description.trim().length < 40) {
      toast.error("La descripción necesita al menos 40 caracteres");
      return;
    }
    if (!Number(form.priceUsd)) {
      toast.error(
        form.operationType === "alquiler"
          ? "Indica la renta mensual en USD"
          : "Indica el precio de venta en USD",
      );
      return;
    }
    if (
      showsBedsBaths(form.type) &&
      (form.beds.trim() === "" || form.baths.trim() === "")
    ) {
      toast.error("Indica habitaciones y baños (0 si no aplica)");
      return;
    }
    const construction = Number(form.areaM2) || 0;
    const lot = Number(form.lotM2) || 0;
    if (showsConstructionM2(form.type) && construction <= 0) {
      toast.error("Indica los m² de construcción");
      return;
    }
    if (showsLotM2(form.type) && lot <= 0 && form.type === "terrenos") {
      toast.error("Indica los m² de terreno");
      return;
    }
    if (
      form.lat == null ||
      form.lng == null ||
      !Number.isFinite(form.lat) ||
      !Number.isFinite(form.lng)
    ) {
      toast.error("Marca la ubicación en el mapa (toca o arrastra el pin)");
      return;
    }
    setBusy(true);
    try {
      const id = await ensureDraft();
      await updateListing({
        id,
        title: form.title.trim(),
        type: form.type,
        operationType: form.operationType,
        cityId: form.cityId,
        neighborhood: form.neighborhood.trim(),
        priceUsd: Number(form.priceUsd) || 0,
        administrationUsd: Number(form.administrationUsd) || 0,
        beds: showsBedsBaths(form.type) ? Number(form.beds) || 0 : 0,
        baths: showsBedsBaths(form.type) ? Number(form.baths) || 0 : 0,
        areaM2: construction,
        lotM2: showsLotM2(form.type) ? lot : undefined,
        description: form.description.trim(),
        features: form.features
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        contactWhatsapp: form.showWhatsapp
          ? form.contactWhatsapp.trim()
          : "",
        contactInstagram: form.showInstagram
          ? form.contactInstagram.trim()
          : "",
        lat: form.lat,
        lng: form.lng,
        images: form.images,
        alt: form.title.trim(),
      });
      toast.success("Borrador guardado");
      setStep(3);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    if (!listingId) return;
    setBusy(true);
    try {
      await updateListing({ id: listingId, images: form.images });
      await publishListing({ id: listingId, representation, declared });
      clearSavedWizard(key);
      toast.success("Inmueble publicado");
      router.push("/dashboard/inmuebles");
    } catch (err) {
      if (err instanceof ConvexError) {
        const data = err.data as { code?: string; message?: string };
        toast.error(
          data.code === "DUPLICATE"
            ? "Este inmueble ya está publicado en Musas. Puedes reclamarlo abajo."
            : (data.message ?? "No se pudo publicar"),
        );
        return;
      }
      toast.error(err instanceof Error ? err.message : "No se pudo publicar");
    } finally {
      setBusy(false);
    }
  }

  function removeImage(src: string) {
    updateImages((images) => images.filter((u) => u !== src));
  }

  function setCoverImage(src: string) {
    updateImages((images) => [src, ...images.filter((u) => u !== src)]);
    toast.success("Foto principal actualizada");
  }

  const checklist = [
    { n: 1, label: "Básicos (venta/alquiler, título, ciudad)" },
    {
      n: 2,
      label:
        form.operationType === "alquiler"
          ? "Detalle, renta USD/mes y pin en mapa"
          : "Detalle, precio USD y pin en mapa",
    },
    { n: 3, label: "Fotos (mín. 1) y publicar" },
  ] as const;

  return (
    <div className="mx-auto max-w-2xl px-5 py-12 sm:px-8">
      <h1 className="text-3xl font-semibold text-foreground">Publicar inmueble</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Venta o alquiler en USD. Completa la checklist — sin letra chica.
      </p>
      <ol className="mt-6 space-y-2" aria-label="Checklist de publicación">
        {checklist.map((item) => {
          const done = step > item.n;
          const current = step === item.n;
          return (
            <li
              key={item.n}
              className={`flex items-center gap-3 text-sm ${
                current
                  ? "text-neon"
                  : done
                    ? "text-muted-foreground"
                    : "text-muted-foreground/60"
              }`}
            >
              <span
                className={`inline-flex size-6 items-center justify-center rounded-full border text-[11px] font-semibold ${
                  current
                    ? "border-neon bg-neon/15"
                    : done
                      ? "border-neon/50 text-neon"
                      : "border-border"
                }`}
                aria-hidden
              >
                {done ? "✓" : item.n}
              </span>
              <span>
                {item.label}
                {current ? " · en curso" : done ? " · listo" : ""}
              </span>
            </li>
          );
        })}
      </ol>

      {draftGone ? (
        <div className="mt-6 rounded-xl border border-border bg-muted/30 p-4 text-sm">
          <p className="text-foreground">
            Este borrador ya no está disponible (se publicó o se eliminó).
          </p>
          <button
            type="button"
            onClick={startOver}
            className="mt-2 font-medium text-neon hover:underline"
          >
            Empezar una publicación nueva
          </button>
        </div>
      ) : showRestoredNotice ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neon/40 bg-neon/10 p-4 text-sm">
          <p className="text-foreground">
            Recuperamos tu borrador
            {form.title.trim() ? ` “${form.title.trim()}”` : ""}
            {form.images.length > 0
              ? ` con ${form.images.length} foto${form.images.length === 1 ? "" : "s"}`
              : ""}
            .
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowRestoredNotice(false)}
              className="font-medium text-neon hover:underline"
            >
              Seguir
            </button>
            <button
              type="button"
              onClick={startOver}
              className="text-muted-foreground hover:underline"
            >
              Empezar de cero
            </button>
          </div>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="mt-8 space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-sm text-muted-foreground">Operación</legend>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["venta", "Vendo"],
                  ["alquiler", "Alquilo"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setForm({ ...form, operationType: id })}
                  className={`rounded-full border px-4 py-2 text-sm ${
                    form.operationType === id
                      ? "border-neon bg-neon/15 text-neon"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="block space-y-1.5 text-sm">
            <span className="text-muted-foreground">Título</span>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
              placeholder="Ej. Apartamento Altamira"
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-muted-foreground">Tipo</span>
            <select
              value={form.type}
              onChange={(e) =>
                setForm({
                  ...form,
                  type: e.target.value as PropertyType,
                })
              }
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
            >
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {PROPERTY_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-muted-foreground">Ciudad</span>
            <select
              value={form.cityId}
              onChange={(e) =>
                setForm({
                  ...form,
                  cityId: e.target.value,
                  lat: null,
                  lng: null,
                })
              }
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
            >
              {CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={!form.title.trim()}
            onClick={() => setStep(2)}
            className="interactive-surface mt-4 inline-flex h-11 items-center rounded-full bg-neon px-6 text-sm font-semibold text-primary-foreground disabled:opacity-40"
          >
            Continuar
          </button>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="mt-8 space-y-4">
          <label className="block space-y-1.5 text-sm">
            <span className="text-muted-foreground">Urbanización / sector</span>
            <SectorAutocomplete
              cityId={form.cityId}
              value={form.neighborhood}
              onChange={(neighborhood) =>
                setForm((prev) => ({ ...prev, neighborhood }))
              }
              onSelectPlace={({ label, coords }) => {
                setForm((prev) => ({
                  ...prev,
                  neighborhood: label,
                  lat: coords.lat,
                  lng: coords.lng,
                }));
                setMapNonce((n) => n + 1);
              }}
            />
            <span className="text-xs text-muted-foreground">
              Escribe y elige una sugerencia: el mapa se centra y coloca el pin.
            </span>
          </label>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Ubicación en el mapa</p>
            <p className="text-xs text-muted-foreground">
              Toca el mapa o arrastra el pin. Obligatorio para publicar — así
              sale en la búsqueda por mapa.
            </p>
            <LocationPickerLazy
              cityId={form.cityId}
              viewNonce={mapNonce}
              value={
                form.lat != null && form.lng != null
                  ? { lat: form.lat, lng: form.lng }
                  : null
              }
              onChange={(coords: LatLng) =>
                setForm((prev) => ({
                  ...prev,
                  lat: coords.lat,
                  lng: coords.lng,
                }))
              }
            />
            {form.lat != null && form.lng != null ? (
              <p className="text-[11px] text-neon/80">
                Pin: {form.lat.toFixed(5)}, {form.lng.toFixed(5)}
              </p>
            ) : (
              <p className="text-[11px] text-amber-200/80">
                Sin pin — elige un sector o toca el mapa.
              </p>
            )}
          </div>
          <label className="block space-y-1.5 text-sm">
            <span className="text-muted-foreground">
              {form.operationType === "alquiler"
                ? "Renta mensual (USD / mes)"
                : "Precio de venta (USD)"}
            </span>
            <input
              value={form.priceUsd}
              onChange={(e) => setForm({ ...form, priceUsd: e.target.value })}
              placeholder={form.operationType === "alquiler" ? "1100" : "220000"}
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-muted-foreground">
              Condominio USD / mes (0 si no aplica)
            </span>
            <input
              value={form.administrationUsd}
              onChange={(e) =>
                setForm({ ...form, administrationUsd: e.target.value })
              }
              placeholder="180"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
            />
          </label>
          {showsBedsBaths(form.type) ? (
            <>
              <label className="block space-y-1.5 text-sm">
                <span className="text-muted-foreground">Habitaciones</span>
                <input
                  value={form.beds}
                  onChange={(e) =>
                    setForm({ ...form, beds: e.target.value.replace(/\D/g, "") })
                  }
                  inputMode="numeric"
                  enterKeyHint="next"
                  placeholder="3"
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
                />
              </label>
              <label className="block space-y-1.5 text-sm">
                <span className="text-muted-foreground">Baños</span>
                <input
                  value={form.baths}
                  onChange={(e) =>
                    setForm({ ...form, baths: e.target.value.replace(/\D/g, "") })
                  }
                  inputMode="numeric"
                  enterKeyHint="next"
                  placeholder="2"
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
                />
              </label>
            </>
          ) : null}
          {showsConstructionM2(form.type) ? (
            <label className="block space-y-1.5 text-sm">
              <span className="text-muted-foreground">m² de construcción</span>
              <input
                value={form.areaM2}
                onChange={(e) => setForm({ ...form, areaM2: e.target.value })}
                placeholder="145"
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
              />
            </label>
          ) : null}
          {showsLotM2(form.type) ? (
            <label className="block space-y-1.5 text-sm">
              <span className="text-muted-foreground">m² de terreno</span>
              <input
                value={form.lotM2}
                onChange={(e) => setForm({ ...form, lotM2: e.target.value })}
                placeholder={form.type === "terrenos" ? "500" : "250"}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
              />
            </label>
          ) : null}
          <label className="block space-y-1.5 text-sm">
            <span className="text-muted-foreground">Descripción (mín. 40 caracteres)</span>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              rows={5}
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
            />
            <span className="text-xs text-muted-foreground">
              {form.description.trim().length}/40 · incluye luz, vista, puestos
            </span>
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-muted-foreground">
              Características (separadas por coma)
            </span>
            <input
              value={form.features}
              onChange={(e) => setForm({ ...form, features: e.target.value })}
              placeholder="Balcón, 2 puestos, vigilancia"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
            />
          </label>
          <label className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm">
            <input
              type="checkbox"
              checked={form.showWhatsapp}
              onChange={(e) =>
                setForm({ ...form, showWhatsapp: e.target.checked })
              }
              className="mt-1"
            />
            <span className="space-y-1">
              <span className="block text-foreground">
                Mostrar WhatsApp en la ficha (opt-in)
              </span>
              <span className="block text-xs text-muted-foreground">
                Opcional. Si no marcas, el contacto sigue por preguntas en
                Musas.
              </span>
            </span>
          </label>
          {form.showWhatsapp ? (
            <label className="block space-y-1.5 text-sm">
              <span className="text-muted-foreground">WhatsApp (con código país)</span>
              <input
                value={form.contactWhatsapp}
                onChange={(e) =>
                  setForm({ ...form, contactWhatsapp: e.target.value })
                }
                placeholder="58412xxxxxxx"
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
              />
            </label>
          ) : null}
          <label className="flex items-start gap-3 rounded-xl border border-border bg-muted/20 px-4 py-3 text-sm">
            <input
              type="checkbox"
              checked={form.showInstagram}
              onChange={(e) =>
                setForm({ ...form, showInstagram: e.target.checked })
              }
              className="mt-1"
            />
            <span className="space-y-1">
              <span className="block text-foreground">
                Mostrar Instagram en la ficha (opt-in)
              </span>
              <span className="block text-xs text-muted-foreground">
                Ideal para asesores con proyección en redes.
              </span>
            </span>
          </label>
          {form.showInstagram ? (
            <label className="block space-y-1.5 text-sm">
              <span className="text-muted-foreground">Instagram (@ o URL)</span>
              <input
                value={form.contactInstagram}
                onChange={(e) =>
                  setForm({ ...form, contactInstagram: e.target.value })
                }
                placeholder="@tuagencia"
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
              />
            </label>
          ) : null}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="h-11 rounded-full border border-border px-5 text-sm text-foreground hover:bg-accent"
            >
              Atrás
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void saveDetails()}
              className="interactive-surface h-11 rounded-full bg-neon px-6 text-sm font-semibold text-primary-foreground"
            >
              Guardar y seguir
            </button>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="mt-8 space-y-6">
          <div>
            <p className="text-sm text-muted-foreground">
              Fotos: mínimo 1 para publicar. Recomendamos{" "}
              <strong className="text-foreground">3–6 fotos</strong> (fachada,
              sala, cocina, habitación). ¿Sesión profesional?{" "}
              <Link
                href={
                  listingId
                    ? `/preferencial?listingId=${listingId}&paquete=fotos`
                    : "/preferencial?paquete=fotos"
                }
                className="text-neon hover:underline"
              >
                Preferencial
              </Link>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {form.images.length} foto{form.images.length === 1 ? "" : "s"}
              {form.images.length > 0 && form.images.length < 3
                ? " · añade más para mejorar la ficha"
                : ""}
              {form.images.length > 0
                ? " · puedes eliminar o marcar la principal"
                : ""}
            </p>
            <div className="mt-3">
              <ListingImageUploadButton
                currentCount={form.images.length}
                onUploaded={(urls) => {
                  updateImages((images) => [...images, ...urls]);
                }}
              />
            </div>
            {form.images.length > 0 ? (
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {form.images.map((src, index) => (
                  <li
                    key={src}
                    className="group relative overflow-hidden rounded-lg border border-border bg-muted/40"
                  >
                    <div className="relative aspect-[4/3] w-full">
                      <ListingImage src={src} alt="" sizes="(max-width: 640px) 50vw, 240px" fit="contain" />
                    </div>
                    {index === 0 ? (
                      <span className="absolute left-2 top-2 rounded-full bg-neon px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                        Principal
                      </span>
                    ) : null}
                    <div className="absolute inset-x-0 bottom-0 flex gap-1 bg-gradient-to-t from-black/70 to-transparent p-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                      {index !== 0 ? (
                        <button
                          type="button"
                          onClick={() => setCoverImage(src)}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-white/15 px-2 py-1.5 text-[11px] text-white backdrop-blur hover:bg-white/25"
                          aria-label="Usar como foto principal"
                        >
                          <Star className="size-3" aria-hidden />
                          Principal
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => removeImage(src)}
                        className="inline-flex items-center justify-center gap-1 rounded-full bg-red-500/80 px-2 py-1.5 text-[11px] text-white hover:bg-red-500"
                        aria-label="Eliminar foto"
                      >
                        <Trash2 className="size-3" aria-hidden />
                        Quitar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {duplicate ? (
            <div className="space-y-3 rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 text-sm">
              <p className="font-medium text-foreground">
                Este inmueble ya está publicado en Musas
              </p>
              <p className="text-muted-foreground">
                Encontramos una ficha de otra persona en el mismo lugar, del
                mismo tipo y con los mismos m². Para evitar duplicados, no se
                puede publicar dos veces.
              </p>
              <Link
                href={`/inmuebles/${duplicate.slug}`}
                target="_blank"
                className="flex items-center gap-3 rounded-lg border border-border bg-background p-2 hover:border-neon/40"
              >
                {duplicate.image ? (
                  <span className="relative block h-14 w-20 shrink-0 overflow-hidden rounded-md">
                    <ListingImage src={duplicate.image} alt="" sizes="80px" />
                  </span>
                ) : null}
                <span className="min-w-0">
                  <span className="block truncate font-medium text-foreground">
                    {duplicate.title}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {duplicate.neighborhood} · USD{" "}
                    {duplicate.priceUsd.toLocaleString("es-VE")}
                    {duplicate.operationType === "alquiler" ? "/mes" : ""}
                  </span>
                </span>
              </Link>
              {claimed ? (
                <p className="text-emerald-700 dark:text-emerald-300">
                  Recibimos tu reclamo. El equipo Musas lo revisará y te
                  escribirá.
                </p>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setBusy(true);
                    void claimDuplicate({ listingId: duplicate._id })
                      .then(() => {
                        setClaimed(true);
                        toast.success("Reclamo enviado al equipo Musas");
                      })
                      .catch((e) =>
                        toast.error(e instanceof Error ? e.message : "Error"),
                      )
                      .finally(() => setBusy(false));
                  }}
                  className="interactive-surface inline-flex h-10 items-center rounded-full border border-amber-600/60 px-4 text-sm font-medium text-amber-800 hover:bg-amber-500/15 dark:text-amber-200"
                >
                  Reclamar este inmueble
                </button>
              )}
            </div>
          ) : null}
          <label className="flex items-start gap-3 rounded-xl border border-border p-4 text-sm">
            <input
              type="checkbox"
              checked={declared}
              onChange={(e) => setDeclared(e.target.checked)}
              className="mt-0.5 size-4 accent-[color:var(--neon)]"
            />
            <span>
              <span className="font-medium text-foreground">
                {declarationLabel}
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {isAgent
                  ? "La ficha mostrará «Exclusiva · Representado por» tu perfil."
                  : "La ficha mostrará «Publicado por su propietario»."}{" "}
                Obligatorio para publicar.
              </span>
            </span>
          </label>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="h-11 rounded-full border border-border px-5 text-sm text-foreground hover:bg-accent"
            >
              Atrás
            </button>
            <button
              type="button"
              disabled={
                busy || form.images.length < 1 || !declared || !!duplicate
              }
              onClick={() => void publish()}
              className="interactive-surface h-11 rounded-full bg-neon px-6 text-sm font-semibold text-primary-foreground disabled:opacity-40"
            >
              {form.operationType === "alquiler"
                ? "Publicar alquiler"
                : "Publicar en venta"}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            Al publicar, la ficha queda visible con el estado{" "}
            <span className="text-foreground">En verificación</span>
            {form.operationType === "alquiler" ? " (alquiler USD/mes)" : ""}.
            Cuando el equipo la revise, verás el check verde{" "}
            <span className="text-emerald-600 dark:text-emerald-400">
              Musas Revisado
            </span>
            .{" "}
            {form.operationType === "venta" ? (
              <>
                ¿Fotos o acompañamiento?{" "}
                <Link
                  href={
                    listingId
                      ? `/preferencial?listingId=${listingId}`
                      : "/preferencial"
                  }
                  className="text-neon hover:underline"
                >
                  Preferencial
                </Link>
                .
              </>
            ) : (
              "Preferencial aplica a venta; alquiler se coordina directo."
            )}
          </p>
        </div>
      ) : null}
    </div>
  );
}
