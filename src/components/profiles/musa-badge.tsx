import { ShieldCheck, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/** Sello de nivel: Musa ✦ (certificada por el equipo) o Agente verificado. */
export function LevelBadge({
  isMusa,
  realtorVerified,
  variant = "inline",
  className,
}: {
  isMusa?: boolean;
  realtorVerified?: boolean;
  variant?: "overlay" | "inline";
  className?: string;
}) {
  if (isMusa) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 text-[11px] font-semibold",
          variant === "overlay"
            ? "rounded-full bg-[color:var(--realtor-amber)] px-2.5 py-1 text-ink shadow-sm"
            : "rounded-full border border-[color:var(--realtor-amber)]/70 bg-[color:var(--realtor-amber)]/10 px-2.5 py-0.5 text-amber-700 dark:text-[color:var(--realtor-amber)]",
          className,
        )}
        title="Musa: agente certificada por el equipo Musas."
      >
        <Sparkles className="size-3" aria-hidden />
        Musa ✦
      </span>
    );
  }
  if (realtorVerified) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 text-[11px] font-semibold",
          variant === "overlay"
            ? "rounded-full bg-emerald-500 px-2.5 py-1 text-white shadow-sm"
            : "rounded-full border border-emerald-500/50 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-700 dark:text-emerald-300",
          className,
        )}
        title="Agente con Plan Agente aprobado por Musas."
      >
        <ShieldCheck className="size-3" aria-hidden />
        Agente verificado
      </span>
    );
  }
  return null;
}
