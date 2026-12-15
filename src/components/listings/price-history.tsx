"use client";

import { useQuery } from "convex/react";
import { useState } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

function usd(n: number) {
  return `$${n.toLocaleString("es-VE", { maximumFractionDigits: 0 })}`;
}

function shortDate(ts: number) {
  return new Date(ts)
    .toLocaleDateString("es-VE", { day: "numeric", month: "short" })
    .replace(".", "");
}

function line(c: { fromUsd: number; toUsd: number; changedAt: number }) {
  const verb = c.toUsd < c.fromUsd ? "Bajó" : "Subió";
  return `${verb} de ${usd(c.fromUsd)} a ${usd(c.toUsd)} el ${shortDate(c.changedAt)}`;
}

/** §10.3: último cambio de precio y, si hay más, "ver historial". */
export function PriceHistory({ listingId }: { listingId: Id<"listings"> }) {
  const changes = useQuery(api.listings.priceHistory, { listingId });
  const [open, setOpen] = useState(false);
  if (!changes || changes.length === 0) return null;
  const [last, ...rest] = changes;
  const down = last.toUsd < last.fromUsd;
  const Icon = down ? TrendingDown : TrendingUp;

  return (
    <div className="mt-2 text-sm">
      <p
        className={
          down
            ? "inline-flex flex-wrap items-center gap-1.5 text-emerald-700 dark:text-emerald-400"
            : "inline-flex flex-wrap items-center gap-1.5 text-muted-foreground"
        }
      >
        <Icon className="size-4" aria-hidden />
        {line(last)}
        {rest.length > 0 ? (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="ml-1 text-xs text-muted-foreground underline underline-offset-2 hover:text-neon"
          >
            {open ? "ocultar" : "ver historial"}
          </button>
        ) : null}
      </p>
      {open ? (
        <ul className="mt-2 space-y-1 border-l border-border pl-3 text-xs text-muted-foreground">
          {rest.map((c) => (
            <li key={c._id}>{line(c)}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
