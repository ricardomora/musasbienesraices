"use client";

import { useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "../../../convex/_generated/api";

export const toastError = (e: unknown) =>
  toast.error(e instanceof Error ? e.message : "Error");

const OPEN_REALTOR_STATUSES = new Set([
  "requested",
  "reviewing",
  "payment_submitted",
  "payment_approved",
]);

/**
 * Datos que comparten el menú lateral, el resumen y las secciones del admin.
 * Convex reutiliza la misma suscripción cuando varios componentes piden la
 * misma query con los mismos argumentos, así que llamarlo en varios sitios no
 * duplica lecturas.
 */
export function useAdminData() {
  const listingReports = useQuery(api.reports.listOpenAdmin, {});
  const profileReports = useQuery(api.profiles.listOpenProfileReportsAdmin, {});
  const listings = useQuery(api.listings.listAllAdmin, {});
  const realtorRequests = useQuery(api.realtors.listAdmin, {});
  const realtors = useQuery(api.realtors.listRealtorsAdmin, {});
  const preferential = useQuery(api.preferential.listAdmin, {});

  const reviewQueue =
    listings
      ?.filter(
        (l) =>
          l.status === "published" &&
          (l.trustBadge === "none" || l.trustBadge == null),
      )
      .sort((a, b) => b.updatedAt - a.updatedAt) ?? [];

  const openRealtor =
    realtorRequests?.filter((r) => OPEN_REALTOR_STATUSES.has(r.status)) ?? [];
  const paymentsToConfirm = openRealtor.filter(
    (r) => r.status === "payment_submitted" || r.status === "payment_approved",
  );
  const openPreferential =
    preferential?.filter(
      (r) => r.status !== "done" && r.status !== "cancelled",
    ) ?? [];

  const counts = {
    reports: (listingReports?.length ?? 0) + (profileReports?.length ?? 0),
    review: reviewQueue.length,
    realtor: openRealtor.length,
    payments: paymentsToConfirm.length,
    preferential: openPreferential.length,
    listings: listings?.length ?? 0,
    published: listings?.filter((l) => l.status === "published").length ?? 0,
    reviewed:
      listings?.filter((l) => l.trustBadge === "musas_reviewed").length ?? 0,
    realtors: realtors?.length ?? 0,
    verifiedRealtors: realtors?.filter((r) => r.realtorVerified).length ?? 0,
  };

  return {
    loading:
      listingReports === undefined ||
      listings === undefined ||
      realtorRequests === undefined,
    listingReports: listingReports ?? [],
    profileReports: profileReports ?? [],
    listings: listings ?? [],
    reviewQueue,
    realtorRequests: realtorRequests ?? [],
    paymentsToConfirm,
    realtors: realtors ?? [],
    preferential: preferential ?? [],
    openPreferential,
    counts,
  };
}
