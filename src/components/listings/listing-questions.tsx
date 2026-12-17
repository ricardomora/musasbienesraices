"use client";

import { SignInHere } from "@/components/auth/sign-in-here";

import { useAuth } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { MessageCircleQuestion } from "lucide-react";
import { toast } from "sonner";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

/** Preguntas públicas de la ficha: quedan a la vista de todos, con su respuesta. */
export function ListingQuestions({
  listingId,
  isOwner,
}: {
  listingId: Id<"listings">;
  isOwner: boolean;
}) {
  const threads = useQuery(api.questions.listForListing, { listingId });
  const ask = useMutation(api.questions.ask);
  const answer = useMutation(api.questions.answer);
  const { isSignedIn } = useAuth();
  const [question, setQuestion] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const list = threads ?? [];

  return (
    <section id="preguntar" className="scroll-mt-24">
      <h2 className="font-[family-name:var(--font-bricolage)] text-2xl font-bold tracking-[-0.5px] text-foreground">
        Preguntas
        {list.length > 0 ? (
          <span className="ml-2 text-base font-medium text-muted-foreground">
            {list.length}
          </span>
        ) : null}
      </h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Pregunta lo que quieras saber. La respuesta queda aquí para todos, así nadie
        pregunta dos veces.
      </p>

      {isOwner ? null : !isSignedIn ? (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-dashed border-border bg-card px-5 py-4 text-sm text-muted-foreground sm:flex-row sm:items-center">
          <span className="flex flex-1 items-center gap-3">
            <MessageCircleQuestion className="size-5 shrink-0 text-primary" aria-hidden />
            ¿Tienes una duda sobre este inmueble?
          </span>
          <SignInHere>
            <button
              type="button"
              className="interactive-surface rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Entrar para preguntar
            </button>
          </SignInHere>
        </div>
      ) : (
        <form
          className="mt-5 rounded-2xl border border-border bg-card p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await ask({ listingId, body: question });
              setQuestion("");
              toast.success("Pregunta enviada");
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "No se pudo enviar");
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="sr-only" htmlFor="pregunta">
            Tu pregunta
          </label>
          <textarea
            id="pregunta"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={3}
            placeholder="Ej. ¿Se puede visitar este fin de semana? ¿Acepta financiamiento?"
            className="w-full resize-none bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <div className="mt-2 flex items-center justify-between gap-3 border-t border-border pt-3">
            <span className="text-xs text-muted-foreground">Mínimo 10 caracteres</span>
            <button
              type="submit"
              disabled={busy || question.trim().length < 10}
              className="interactive-surface inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              Preguntar
            </button>
          </div>
        </form>
      )}

      {list.length > 0 ? (
        <ul className="mt-6 space-y-4">
          {list.map((t) => (
            <li key={t._id} className="rounded-2xl border border-border bg-card p-4">
              <p className="text-xs font-medium text-muted-foreground">{t.askerName}</p>
              <p className="mt-1 text-foreground">{t.body}</p>
              {t.answer ? (
                <div className="mt-3 rounded-xl bg-secondary px-3.5 py-3">
                  <p className="text-xs font-semibold text-primary">Respuesta</p>
                  <p className="mt-1 text-sm text-foreground">{t.answer.body}</p>
                </div>
              ) : isOwner ? (
                <form
                  className="mt-3 space-y-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await answer({
                        questionId: t._id as Id<"questions">,
                        body: replyDrafts[t._id] ?? "",
                      });
                      toast.success("Respuesta publicada");
                      setReplyDrafts((d) => ({ ...d, [t._id]: "" }));
                    } catch (err) {
                      toast.error(
                        err instanceof Error ? err.message : "No se pudo responder",
                      );
                    }
                  }}
                >
                  <textarea
                    value={replyDrafts[t._id] ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((d) => ({ ...d, [t._id]: e.target.value }))
                    }
                    rows={2}
                    placeholder="Escribe tu respuesta…"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                  <button
                    type="submit"
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    Responder
                  </button>
                </form>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">Esperando respuesta</p>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
