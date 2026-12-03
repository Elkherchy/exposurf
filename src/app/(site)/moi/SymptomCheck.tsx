"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Description, Label, Switch, toast } from "@heroui/react";
import { Choices } from "@/components/Choices";
import { SYMPTOMS } from "@/lib/domain";

/** Suivi santé à J+1 / J+2 : deux touches, « rien à signaler » compte autant qu'un symptôme. */
export function SymptomCheck({ sessionId, day, question }: { sessionId: string; day: 1 | 2 | 3; question: string }) {
  const router = useRouter();
  const [types, setTypes] = useState<string[]>([]);
  const [sawDoctor, setSawDoctor] = useState(false);
  const [pending, setPending] = useState<"none" | "send" | null>(null);

  async function send(payload: string[], which: "none" | "send") {
    setPending(which);
    try {
      const response = await fetch(`/api/sessions/${sessionId}/symptoms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ day, types: payload, sawDoctor: payload.length > 0 && sawDoctor }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      toast.success(payload.length ? "Merci, c’est noté. Prenez soin de vous." : "Merci, bonne nouvelle !");
      router.refresh();
    } catch (error) {
      toast.danger(error instanceof Error && error.message ? error.message : "Réponse non envoyée");
    } finally {
      setPending(null);
    }
  }

  return (
    <section
      aria-labelledby="check-title"
      className="panel grid gap-6 border-primary/40 p-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-10 md:p-7"
    >
      <div className="flex flex-col items-start gap-4">
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/[0.06] px-3 py-1 text-xs text-primary-ink">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
          Suivi santé, jour {day}
        </span>
        <h2 id="check-title" className="font-display text-xl leading-snug font-medium tracking-display text-ink md:text-2xl">
          {question}
        </h2>
        <Button
          variant="outline"
          className="h-11 rounded-lg border-line-strong px-5 font-medium text-ink"
          isPending={pending === "none"}
          isDisabled={pending !== null}
          onPress={() => send([], "none")}
        >
          Tout va bien
        </Button>
        <div className="flex flex-wrap gap-2" aria-label="Répondre en une touche">{[{ id: "skin", label: "Peau irritée" }, { id: "ear", label: "Douleur d’oreille" }, { id: "gastro", label: "Mal au ventre" }].map((s) => <button key={s.id} type="button" disabled={pending !== null} onClick={() => void send([s.id], "send")} className="min-h-12 rounded-lg border border-line-strong px-4 text-sm disabled:opacity-50">{s.label}</button>)}</div>
      </div>
      <div className="flex flex-col gap-5 border-t border-line pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-10">
        <Choices multiple label="Ou bien j’ai eu" options={SYMPTOMS} value={types} onChange={setTypes} />
        {types.length > 0 && (
          <>
            <Switch isSelected={sawDoctor} onChange={setSawDoctor} className="flex flex-col gap-0.5">
              <Switch.Content className="flex min-w-0 cursor-pointer flex-row items-start gap-3">
                <Switch.Control className="mt-0.5 shrink-0">
                  <Switch.Thumb />
                </Switch.Control>
                <Label className="cursor-pointer text-sm font-medium text-ink">J’ai consulté un médecin</Label>
              </Switch.Content>
              <Description className="pl-[3.25rem] text-sm text-ink-muted">Aide Surfrider à mesurer la gravité.</Description>
            </Switch>
            <Button
              className="h-11 self-start rounded-lg bg-ink px-5 font-medium text-canvas hover:opacity-90"
              isPending={pending === "send"}
              isDisabled={pending !== null}
              onPress={() => send(types, "send")}
            >
              Envoyer ma réponse
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
