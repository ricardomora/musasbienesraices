"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { ListingImage } from "@/components/listings/listing-image";
import { cityName } from "@/data/cities";
import { formatPrice } from "@/lib/money";
import { PROPERTY_TYPE_LABELS } from "@/lib/property-types";
import {
  BasicsFields,
  ContactFields,
  DetailsFields,
  EMPTY_LISTING_FORM,
  LocationFields,
  PUBLISH_STEPS,
  PhotosField,
  Stepper,
  hasErrors,
  listingPayload,
  validateBasics,
  validateDetails,
  validateLocation,
  validatePhotos,
  type ListingFormErrors,
  type ListingFormValues,
} from "@/components/sell/listing-form";
import { cn } from "@/lib/utils";

const TOTAL = PUBLISH_STEPS.length;

const STEP_INTRO: Record<number, { title: string; body: string }> = {
  1: {
    title: "Empecemos por lo básico",
    body: "Qué quieres hacer y qué tipo de inmueble es.",
  },
  2: { title: "¿Dónde está?", body: "El sector y el pin en el mapa." },
  3: { title: "¿Cómo es?", body: "Precio, medidas y lo que lo hace especial." },
  4: { title: "Sube tus fotos", body: "Es lo primero que mira la gente." },
  5: {
    title: "Revisa y publica",
    body: "Último paso: cómo te contactan y tu declaración.",
  },
};

type SavedWizard = {
  /** 2 = asistente de 5 pasos. Sin versión = el de 3 pasos anterior. */
  version?: number;
  step: number;
  maxReached?: number;
  listingId: Id<"listings"> | null;
  form: ListingFormValues;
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
    // Borradores del asistente anterior (3 pasos): su paso 3 eran las fotos.
    const step =
      saved.version === 2 ? saved.step : saved.step === 3 ? 4 : saved.step;
    if (!Number.isInteger(step) || step < 1 || step > TOTAL) return null;
    return {
      ...saved,
      step,
      maxReached: Math.max(step, saved.maxReached ?? step),
      form: { ...EMPTY_LISTING_FORM, ...saved.form },
    };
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

function validateStep(
  step: number,
  form: ListingFormValues,
): ListingFormErrors {
  if (step === 1) return validateBasics(form);
  if (step === 2) return validateLocation(form);
  if (step === 3) return validateDetails(form);
  if (step === 4) return validatePhotos(form);
  return {};
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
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
  const [maxReached, setMaxReached] = useState(restored?.maxReached ?? 1);
  const [listingId, setListingId] = useState<Id<"listings"> | null>(
    restored?.listingId ?? null,
  );
  const [busy, setBusy] = useState(false);
  // §10.2: declaración obligatoria (propietario o exclusiva) al publicar.
  const [declared, setDeclared] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [mapNonce, setMapNonce] = useState(0);
  const [form, setForm] = useState<ListingFormValues>(
    restored?.form ?? EMPTY_LISTING_FORM,
  );
  const [showErrors, setShowErrors] = useState(false);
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
    step === TOTAL && listingId ? { id: listingId } : "skip",
  );
  const isAgent = me?.accountKind === "realtor";
  const representation = isAgent ? "exclusive_agent" : "owner";

  const draftGone =
    listingId !== null &&
    serverDraft !== undefined &&
    (serverDraft === null || serverDraft.status !== "draft");

  useEffect(() => {
    if (!key) return;
    try {
      const value: SavedWizard = {
        version: 2,
        step,
        maxReached,
        listingId,
        form,
        savedAt: Date.now(),
      };
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* almacenamiento lleno o bloqueado: el asistente sigue funcionando */
    }
  }, [key, step, maxReached, listingId, form]);

  const set = (patch: Partial<ListingFormValues>) =>
    setForm((prev) => ({ ...prev, ...patch }));
  const errors = showErrors ? validateStep(step, form) : {};

  function startOver() {
    if (listingId && !draftGone) {
      toast.message("El borrador anterior sigue en Mis inmuebles");
    }
    clearSavedWizard(key);
    setStep(1);
    setMaxReached(1);
    setListingId(null);
    setForm(EMPTY_LISTING_FORM);
    setShowRestoredNotice(false);
    setShowErrors(false);
    setMapNonce((n) => n + 1);
  }

  /** Al llegar al último paso, el contacto se rellena con el de la cuenta (P2). */
  function withAccountContact(prev: ListingFormValues): ListingFormValues {
    if (prev.contactTouched || !me) return prev;
    const phone = me.contactPhone?.trim() ?? "";
    const ig = me.contactInstagram?.trim() ?? "";
    return {
      ...prev,
      contactWhatsapp: prev.contactWhatsapp || phone,
      showWhatsapp: prev.showWhatsapp || phone !== "",
      contactInstagram: prev.contactInstagram || ig,
      showInstagram: prev.showInstagram || ig !== "",
    };
  }

  function goTo(n: number) {
    if (n === TOTAL) setForm(withAccountContact);
    setStep(n);
    setMaxReached((m) => Math.max(m, n));
    setShowErrors(false);
    scrollToTop();
  }

  /** Guarda las fotos en el borrador al momento, para no perderlas al recargar. */
  function updateImages(images: string[]) {
    set({ images });
    if (!listingId || draftGone) return;
    updateListing({ id: listingId, images }).catch(() => {
      toast.error("No se pudieron guardar las fotos en el borrador");
    });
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

  async function next() {
    const stepErrors = validateStep(step, form);
    if (hasErrors(stepErrors)) {
      setShowErrors(true);
      return;
    }
    if (step === 3) {
      // Desde aquí el borrador vive en Mis inmuebles.
      setBusy(true);
      try {
        const id = await ensureDraft();
        await updateListing({ id, ...listingPayload(form) });
        toast.success("Borrador guardado");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo guardar");
        return;
      } finally {
        setBusy(false);
      }
    }
    goTo(step + 1);
  }

  // Lo que falta para publicar, en palabras (P5).
  const missing: string[] = [];
  if (hasErrors(validateBasics(form))) missing.push("Título (paso 1)");
  if (hasErrors(validateLocation(form)))
    missing.push("Sector y pin en el mapa (paso 2)");
  if (hasErrors(validateDetails(form)))
    missing.push("Precio, medidas y descripción (paso 3)");
  if (hasErrors(validatePhotos(form)))
    missing.push("Al menos una foto (paso 4)");
  if (!declared)
    missing.push(
      isAgent
        ? "Confirmar que tienes la exclusiva"
        : "Confirmar que eres el propietario",
    );
  if (duplicate) missing.push("Este inmueble ya está publicado en Musas");

  async function publish() {
    if (!listingId || missing.length > 0) return;
    setBusy(true);
    try {
      await updateListing({ id: listingId, ...listingPayload(form) });
      await publishListing({ id: listingId, representation, declared });
      clearSavedWizard(key);
      toast.success("¡Tu inmueble está publicado!");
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

  const intro = STEP_INTRO[step];
  const isRent = form.operationType === "alquiler";

  return (
    <div className="mx-auto max-w-3xl px-5 pb-36 pt-8 sm:px-8 sm:pb-20 sm:pt-12">
      <p className="text-sm font-medium text-primary">Publicar inmueble</p>
      <div className="mt-4">
        <Stepper
          steps={PUBLISH_STEPS}
          current={step}
          maxReached={maxReached}
          onGo={goTo}
        />
      </div>

      {draftGone ? (
        <div className="mt-6 rounded-2xl border border-border bg-card p-4 text-sm">
          <p className="text-foreground">
            Este borrador ya no está disponible (se publicó o se eliminó).
          </p>
          <button
            type="button"
            onClick={startOver}
            className="mt-2 font-semibold text-primary hover:underline"
          >
            Empezar una publicación nueva
          </button>
        </div>
      ) : showRestoredNotice ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/25 bg-secondary p-4 text-sm">
          <p className="text-foreground">
            Recuperamos tu borrador
            {form.title.trim() ? ` “${form.title.trim()}”` : ""}
            {form.images.length > 0
              ? ` con ${form.images.length} foto${form.images.length === 1 ? "" : "s"}`
              : ""}
            .
          </p>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setShowRestoredNotice(false)}
              className="font-semibold text-primary hover:underline"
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

      <section className="mt-8 rounded-3xl border border-border bg-card p-5 sm:p-8">
        <h1 className="font-[family-name:var(--font-bricolage)] text-[1.75rem] leading-tight font-bold tracking-[-0.6px] text-foreground sm:text-[2rem]">
          {intro.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{intro.body}</p>

        {showErrors && hasErrors(errors) ? (
          <p
            className="mt-5 rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
            role="alert"
          >
            Revisa los campos marcados en rojo para seguir.
          </p>
        ) : null}

        <div className="mt-6">
          {step === 1 ? (
            <BasicsFields form={form} set={set} errors={errors} />
          ) : null}
          {step === 2 ? (
            <LocationFields
              form={form}
              set={set}
              errors={errors}
              mapNonce={mapNonce}
              onRecenter={() => setMapNonce((n) => n + 1)}
            />
          ) : null}
          {step === 3 ? (
            <DetailsFields form={form} set={set} errors={errors} />
          ) : null}
          {step === 4 ? (
            <>
              <PhotosField
                images={form.images}
                onChange={updateImages}
                error={errors.images}
              />
              <p className="mt-5 text-xs text-muted-foreground">
                ¿Prefieres fotos profesionales?{" "}
                <Link
                  href={
                    listingId
                      ? `/preferencial?listingId=${listingId}&paquete=fotos`
                      : "/preferencial?paquete=fotos"
                  }
                  className="font-semibold text-primary hover:underline"
                >
                  Pide una sesión con Musas
                </Link>
                .
              </p>
            </>
          ) : null}

          {step === 5 ? (
            <div className="space-y-8">
              {/* Resumen */}
              <div className="flex gap-4 rounded-2xl bg-secondary p-3">
                <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-muted sm:h-24 sm:w-32">
                  {form.images[0] ? (
                    <ListingImage src={form.images[0]} alt="" sizes="128px" />
                  ) : null}
                </div>
                <div className="min-w-0 py-1">
                  <p className="text-xs text-muted-foreground">
                    {isRent ? "En alquiler" : "En venta"} ·{" "}
                    {PROPERTY_TYPE_LABELS[form.type]}
                  </p>
                  <p className="truncate font-semibold text-foreground">
                    {form.title || "Sin título"}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-muted-foreground">
                    <MapPin className="size-3.5 shrink-0" aria-hidden />
                    {form.neighborhood || "Sin sector"}, {cityName(form.cityId)}
                  </p>
                  <p className="mt-1 text-lg font-bold text-primary">
                    {Number(form.priceUsd)
                      ? formatPrice(Number(form.priceUsd), form.operationType)
                      : "Sin precio"}
                  </p>
                </div>
              </div>

              <div>
                <h2 className="text-base font-semibold text-foreground">
                  ¿Cómo te contactan?
                </h2>
                <p className="mt-0.5 mb-3 text-sm text-muted-foreground">
                  Lo tomamos de tu cuenta. Puedes apagarlo si prefieres solo
                  preguntas.
                </p>
                <ContactFields form={form} set={set} errors={{}} />
              </div>

              {duplicate ? (
                <div className="space-y-3 rounded-2xl border border-amber-500/50 bg-amber-500/10 p-4 text-sm">
                  <p className="font-semibold text-foreground">
                    Este inmueble ya está publicado en Musas
                  </p>
                  <p className="text-muted-foreground">
                    Encontramos una ficha de otra persona en el mismo lugar, del
                    mismo tipo y con los mismos m². Para evitar duplicados, no
                    se puede publicar dos veces.
                  </p>
                  <Link
                    href={`/inmuebles/${duplicate.slug}`}
                    target="_blank"
                    className="flex items-center gap-3 rounded-xl border border-border bg-background p-2 hover:border-primary/40"
                  >
                    {duplicate.image ? (
                      <span className="relative block h-14 w-20 shrink-0 overflow-hidden rounded-lg">
                        <ListingImage
                          src={duplicate.image}
                          alt=""
                          sizes="80px"
                        />
                      </span>
                    ) : null}
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-foreground">
                        {duplicate.title}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {duplicate.neighborhood} ·{" "}
                        {formatPrice(
                          duplicate.priceUsd,
                          duplicate.operationType,
                        )}
                      </span>
                    </span>
                  </Link>
                  {claimed ? (
                    <p className="text-emerald-700 dark:text-emerald-300">
                      Recibimos tu reclamo. El equipo de Musas lo revisará y te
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
                            toast.success("Reclamo enviado al equipo de Musas");
                          })
                          .catch((e) =>
                            toast.error(
                              e instanceof Error ? e.message : "Error",
                            ),
                          )
                          .finally(() => setBusy(false));
                      }}
                      className="interactive-surface inline-flex h-10 items-center rounded-full border border-amber-600/60 px-4 text-sm font-medium text-amber-800 hover:bg-amber-500/15 dark:text-amber-200"
                    >
                      Es mío: reclamar este inmueble
                    </button>
                  )}
                </div>
              ) : null}

              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm transition",
                  declared ? "border-primary bg-primary/5" : "border-border",
                )}
              >
                <input
                  type="checkbox"
                  checked={declared}
                  onChange={(e) => setDeclared(e.target.checked)}
                  className="mt-0.5 size-5 accent-[color:var(--primary)]"
                />
                <span>
                  <span className="flex items-center gap-1.5 font-semibold text-foreground">
                    <ShieldCheck className="size-4 text-primary" aria-hidden />
                    {isAgent
                      ? "Tengo la exclusiva autorizada por el propietario"
                      : "Soy el propietario de este inmueble"}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {isAgent
                      ? "Tu ficha dirá «Exclusiva» y llevará a tu perfil."
                      : "Tu ficha dirá «Publicado por su propietario»."}
                  </span>
                </span>
              </label>

              <div className="rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">
                Al publicar, tu ficha queda visible enseguida. Cuando el equipo
                de Musas la revise, aparecerá el sello{" "}
                <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                  Revisado por Musas
                </span>
                .
              </div>

              {missing.length > 0 ? (
                <div className="text-sm">
                  <p className="font-semibold text-foreground">
                    Para publicar falta:
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {missing.map((m) => (
                      <li
                        key={m}
                        className="flex items-center gap-2 text-muted-foreground"
                      >
                        <span
                          className="size-1.5 rounded-full bg-destructive"
                          aria-hidden
                        />
                        {m}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                  <Check className="size-4" aria-hidden /> Todo listo para
                  publicar
                </p>
              )}
            </div>
          ) : null}
        </div>
      </section>

      {/* Navegación: fija abajo en móvil */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:static sm:mt-6 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => goTo(step - 1)}
              className="interactive-surface inline-flex h-12 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-medium text-foreground hover:bg-accent"
            >
              <ArrowLeft className="size-4" aria-hidden />
              Atrás
            </button>
          ) : (
            <span />
          )}
          {step < TOTAL ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void next()}
              className="interactive-surface inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-60 sm:flex-none"
            >
              {busy ? "Guardando…" : `Siguiente: ${PUBLISH_STEPS[step]}`}
              <ArrowRight className="size-4" aria-hidden />
            </button>
          ) : (
            <button
              type="button"
              disabled={busy || missing.length > 0}
              onClick={() => void publish()}
              className="interactive-surface inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-50 sm:flex-none"
            >
              {busy
                ? "Publicando…"
                : isRent
                  ? "Publicar alquiler"
                  : "Publicar en venta"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
