"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ArrowLeft, ExternalLink, ShieldCheck } from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { BackendGate } from "@/components/system/backend-gate";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { ListingPreferentialModule } from "@/components/dashboard/listing-preferential-module";
import { ListingStatusModule } from "@/components/dashboard/listing-status-module";
import {
  BasicsFields,
  ContactFields,
  DetailsFields,
  EMPTY_LISTING_FORM,
  LocationFields,
  PhotosField,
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

type MyListing = NonNullable<FunctionReturnType<typeof api.listings.getMine>>;

const SECTIONS = [
  { id: "basico", label: "Lo básico" },
  { id: "ubicacion", label: "Dónde está" },
  { id: "detalle", label: "Cómo es" },
  { id: "fotos", label: "Fotos" },
  { id: "contacto", label: "Contacto" },
] as const;

const STATUS_LABEL: Record<string, string> = {
  draft: "Borrador",
  published: "Publicada",
  paused: "Pausada",
  sold: "Vendida",
  rented: "Alquilada",
};

function formFromListing(l: MyListing): ListingFormValues {
  return {
    ...EMPTY_LISTING_FORM,
    title: l.title,
    type: l.type,
    operationType: l.operationType ?? "venta",
    cityId: l.cityId,
    neighborhood: l.neighborhood,
    priceUsd: l.priceUsd ? String(l.priceUsd) : "",
    administrationUsd: l.administrationUsd ? String(l.administrationUsd) : "",
    beds: String(l.beds),
    baths: String(l.baths),
    areaM2: l.areaM2 ? String(l.areaM2) : "",
    lotM2: l.lotM2 ? String(l.lotM2) : "",
    description: l.description,
    features: l.features.join(", "),
    contactWhatsapp: l.contactWhatsapp ?? "",
    showWhatsapp: !!l.contactWhatsapp?.trim(),
    contactInstagram: l.contactInstagram ?? "",
    showInstagram: !!l.contactInstagram?.trim(),
    contactTouched: true,
    lat: typeof l.lat === "number" ? l.lat : null,
    lng: typeof l.lng === "number" ? l.lng : null,
    images: l.images,
  };
}

function allErrors(f: ListingFormValues): ListingFormErrors {
  return {
    ...validateBasics(f),
    ...validateLocation(f),
    ...validateDetails(f),
    ...validatePhotos(f),
  };
}

function SectionCard({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-28 rounded-3xl border border-border bg-card p-5 sm:p-7"
    >
      <h2 className="mb-5 font-[family-name:var(--font-bricolage)] text-xl font-bold tracking-[-0.4px] text-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

function EditListingForm({ listing }: { listing: MyListing }) {
  const router = useRouter();
  const id = listing._id as Id<"listings">;
  const me = useQuery(api.users.me);
  const preferentialRequests = useQuery(api.preferential.myRequests);
  const updateListing = useMutation(api.listings.updateListing);
  const publishListing = useMutation(api.listings.publishListing);
  const [initial] = useState(() => formFromListing(listing));
  const [form, setForm] = useState<ListingFormValues>(initial);
  const [mapNonce, setMapNonce] = useState(0);
  const [showErrors, setShowErrors] = useState(false);
  const [declared, setDeclared] = useState(false);
  const [busy, setBusy] = useState(false);
  const [savedForm, setSavedForm] = useState(initial);

  const set = (patch: Partial<ListingFormValues>) =>
    setForm((prev) => ({ ...prev, ...patch }));
  const errors = showErrors ? allErrors(form) : {};
  const dirty = JSON.stringify(form) !== JSON.stringify(savedForm);
  const isDraft = listing.status === "draft";
  const isAgent = me?.accountKind === "realtor";

  async function save(): Promise<boolean> {
    const e = allErrors(form);
    // Un borrador se puede guardar incompleto; una ficha publicada no.
    const blocking = isDraft ? validateBasics(form) : e;
    if (hasErrors(blocking)) {
      setShowErrors(true);
      toast.error("Revisa los campos marcados en rojo");
      return false;
    }
    setBusy(true);
    try {
      await updateListing({ id, ...listingPayload(form) });
      setSavedForm(form);
      toast.success("Cambios guardados");
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    if (hasErrors(allErrors(form))) {
      setShowErrors(true);
      toast.error("Completa los campos marcados para publicar");
      return;
    }
    if (!declared) {
      toast.error("Confirma tu declaración para publicar");
      return;
    }
    if (!(await save())) return;
    setBusy(true);
    try {
      await publishListing({
        id,
        representation: isAgent ? "exclusive_agent" : "owner",
        declared: true,
      });
      toast.success("¡Tu inmueble está publicado!");
      router.push(`/inmuebles/${listing.slug}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo publicar");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-36 pt-8 sm:px-8 lg:pb-16">
      <Link
        href="/dashboard/inmuebles"
        className="interactive-surface inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Mis inmuebles
      </Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
            {STATUS_LABEL[listing.status] ?? listing.status}
          </span>
          <h1 className="mt-2 font-[family-name:var(--font-bricolage)] text-[1.75rem] leading-tight font-bold tracking-[-0.6px] text-foreground sm:text-[2.1rem]">
            {form.title || "Editar inmueble"}
          </h1>
        </div>
        <Link
          href={`/inmuebles/${listing.slug}`}
          target="_blank"
          className="interactive-surface inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-accent"
        >
          <ExternalLink className="size-4" aria-hidden />
          Ver ficha
        </Link>
      </div>

      {/* Atajos a cada sección */}
      <nav
        aria-label="Secciones"
        className="sticky top-0 z-20 -mx-5 mt-6 overflow-x-auto border-b border-border bg-background/95 px-5 py-3 backdrop-blur-md sm:-mx-8 sm:px-8 [scrollbar-width:none]"
      >
        <ul className="flex gap-2">
          {SECTIONS.map((s, i) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-card px-3.5 text-sm text-foreground hover:border-primary/40"
              >
                <span className="text-xs font-bold text-primary">{i + 1}</span>
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <div className="min-w-0 space-y-5">
          <SectionCard id="basico" title="Lo básico">
            <BasicsFields form={form} set={set} errors={errors} />
          </SectionCard>
          <SectionCard id="ubicacion" title="Dónde está">
            <LocationFields
              form={form}
              set={set}
              errors={errors}
              mapNonce={mapNonce}
              onRecenter={() => setMapNonce((n) => n + 1)}
            />
          </SectionCard>
          <SectionCard id="detalle" title="Cómo es">
            <DetailsFields form={form} set={set} errors={errors} />
          </SectionCard>
          <SectionCard id="fotos" title="Fotos">
            <PhotosField
              images={form.images}
              onChange={(images) => set({ images })}
              error={errors.images}
            />
          </SectionCard>
          <SectionCard id="contacto" title="Contacto">
            <ContactFields form={form} set={set} errors={errors} />
          </SectionCard>

          {isDraft ? (
            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm transition",
                declared
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card",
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
                  Necesario para publicar.
                </span>
              </span>
            </label>
          ) : null}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <ListingStatusModule
            listingId={id}
            status={listing.status}
            operationType={listing.operationType ?? "venta"}
            statusReason={listing.statusReason}
            soldPriceUsd={listing.soldPriceUsd}
          />
          <ListingPreferentialModule
            listingId={id}
            requests={preferentialRequests}
            compact
          />
        </aside>
      </div>

      {/* Barra para guardar, siempre a mano */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 sm:px-3">
          <p className="hidden text-sm text-muted-foreground sm:block">
            {dirty ? "Tienes cambios sin guardar" : "Todo guardado"}
          </p>
          <div className="flex flex-1 items-center justify-end gap-2 sm:flex-none">
            <button
              type="button"
              disabled={busy || !dirty}
              onClick={() => void save()}
              className={cn(
                "interactive-surface inline-flex h-12 flex-1 items-center justify-center rounded-full px-6 text-sm font-semibold disabled:opacity-50 sm:flex-none",
                isDraft
                  ? "border border-border bg-card text-foreground hover:bg-accent"
                  : "bg-primary text-primary-foreground",
              )}
            >
              {busy ? "Guardando…" : dirty ? "Guardar cambios" : "Guardado"}
            </button>
            {isDraft ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void publish()}
                className="interactive-surface inline-flex h-12 flex-1 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-50 sm:flex-none"
              >
                Publicar
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function EditListing() {
  const params = useParams<{ id: string }>();
  const listing = useQuery(api.listings.getMine, {
    id: params.id as Id<"listings">,
  });

  if (listing === undefined) {
    return <p className="p-10 text-muted-foreground">Cargando…</p>;
  }
  if (listing === null) {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <p className="text-muted-foreground">
          No encontramos este inmueble en tu cuenta.
        </p>
        <Link
          href="/dashboard/inmuebles"
          className="mt-3 inline-block font-semibold text-primary"
        >
          Volver a Mis inmuebles
        </Link>
      </div>
    );
  }
  return <EditListingForm key={listing._id} listing={listing} />;
}

export default function EditListingPage() {
  return (
    <main className="flex-1 bg-background">
      <BackendGate feature="editar inmuebles">
        <DashboardNav />
        <EditListing />
      </BackendGate>
    </main>
  );
}
