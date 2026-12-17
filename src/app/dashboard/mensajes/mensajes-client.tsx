"use client";

import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { BackendGate } from "@/components/system/backend-gate";

function Inbox() {
  const threads = useQuery(api.questions.inboxForSeller);
  const answer = useMutation(api.questions.answer);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
      <h1 className="text-2xl font-semibold text-foreground">Preguntas</h1>
      <h2 className="mt-6 text-lg font-semibold text-foreground">Recibidas en tus fichas</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Responde desde aquí — el hilo queda público en la ficha del inmueble.
      </p>
      <ul className="mt-4 space-y-4">
        {(threads ?? []).map((t) => (
          <li
            key={t.question._id}
            className="rounded-xl border border-border p-4"
          >
            <p className="text-xs text-muted-foreground">
              {t.askerName} ·{" "}
              <Link
                href={`/inmuebles/${t.listingSlug}`}
                className="text-neon hover:underline"
              >
                {t.listingTitle}
              </Link>
            </p>
            <p className="mt-2 text-foreground">{t.question.body}</p>
            {t.answer ? (
              <p className="mt-3 border-l-2 border-neon/40 pl-3 text-sm text-foreground">
                {t.answer.body}
              </p>
            ) : (
              <form
                className="mt-3 space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void answer({
                    questionId: t.question._id as Id<"questions">,
                    body: drafts[t.question._id] ?? "",
                  })
                    .then(() => toast.success("Respondido"))
                    .catch((err) =>
                      toast.error(
                        err instanceof Error ? err.message : "Error",
                      ),
                    );
                }}
              >
                <label className="block space-y-1">
                  <span className="text-xs text-muted-foreground">Tu respuesta</span>
                  <textarea
                    value={drafts[t.question._id] ?? ""}
                    onChange={(e) =>
                      setDrafts((d) => ({
                        ...d,
                        [t.question._id]: e.target.value,
                      }))
                    }
                    rows={2}
                    placeholder="Disponibilidad, visitas, documentos…"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </label>
                <button
                  type="submit"
                  className="text-sm font-medium text-neon hover:underline"
                >
                  Publicar respuesta
                </button>
              </form>
            )}
          </li>
        ))}
        {threads?.length === 0 ? (
          <p className="text-muted-foreground">
            Sin preguntas todavía. Cuando un comprador pregunte en tu ficha,
            aparece aquí para responder.
          </p>
        ) : null}
      </ul>
    </div>
  );
}

function AskedQuestions() {
  const rows = useQuery(api.dashboard.myQuestions);
  return (
    <section
      id="preguntas-que-hice"
      className="mx-auto max-w-3xl scroll-mt-24 px-5 pb-12 sm:px-8"
    >
      <h2 className="text-lg font-semibold text-foreground">Preguntas que hiciste</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Te avisamos en Notificaciones cuando te responden.
      </p>
      {rows?.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Aún no has preguntado en ninguna ficha.
        </p>
      ) : (
        <ul className="mt-4 space-y-4">
          {(rows ?? []).map((q) => (
            <li key={q._id} className="rounded-xl border border-border p-4">
              <p className="text-xs text-muted-foreground">
                {q.listingSlug ? (
                  <Link href={`/inmuebles/${q.listingSlug}`} className="text-neon hover:underline">
                    {q.listingTitle}
                  </Link>
                ) : (
                  q.listingTitle
                )}
              </p>
              <p className="mt-2 text-foreground">{q.body}</p>
              {q.answer ? (
                <p className="mt-3 border-l-2 border-neon/40 pl-3 text-sm text-foreground">
                  {q.answer.body}
                </p>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">Esperando respuesta…</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function MensajesPage() {
  return (
    <>
      <BackendGate feature="mensajes">
        <Inbox />
        <AskedQuestions />
      </BackendGate>
    </>
  );
}
