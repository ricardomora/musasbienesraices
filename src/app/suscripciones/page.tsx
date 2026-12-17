import type { Metadata } from "next";
import { RealtorSubscriptionsPage } from "@/components/realtors/realtor-subscriptions-page";

export const metadata: Metadata = {
  title: "Plan Agente",
  description:
    "Plan Agente Musas: publica sin esperas, insignia de agente verificado y tu página de agente. Desde USD 15 al mes.",
};

export default function SuscripcionesPage() {
  return <RealtorSubscriptionsPage />;
}
