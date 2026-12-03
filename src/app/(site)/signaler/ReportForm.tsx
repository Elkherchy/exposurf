"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, toast } from "@heroui/react";
import { ArrowRight } from "lucide-react";
import { CheckGrid, Field, FloatField, FormStep } from "@/components/form";
import { POLLUTIONS } from "@/lib/domain";
import { OceanActions } from "@/components/OceanActions";

export function ReportForm({ spots, initialSpot }: { spots: { id: string; label: string }[]; initialSpot: string }) {
  const router = useRouter();
  const [spotId, setSpotId] = useState(initialSpot);
  const [types, setTypes] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const local: Record<string, string> = {};
    if (!spotId) local.spotId = "Choisissez le spot.";
    if (types.length === 0) local.types = "Choisissez au moins un type de pollution.";
    setErrors(local);
    if (Object.keys(local).length) return;

    setPending(true);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spotId, types, comment: comment.trim() || undefined }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      toast.success("Signalement envoyé", { description: "Merci : les surfeurs du spot sont prévenus." });
      router.push(`/spots/${spotId}`);
      router.refresh();
    } catch (error) {
      toast.danger(error instanceof Error && error.message ? error.message : "Signalement non envoyé. Réessayez.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="panel flex flex-col gap-10 p-5 md:p-8">

      <FormStep n={1} title="Où ?" done={Boolean(spotId)}>
        <div className="grid gap-3 md:grid-cols-2">
          <FloatField label="Spot" htmlFor="report-spot" required error={errors.spotId}>
            <select
              id="report-spot"
              value={spotId}
              onChange={(e) => setSpotId(e.target.value)}
              aria-invalid={Boolean(errors.spotId)}
              aria-describedby={errors.spotId ? "report-spot-error" : undefined}
              className="float-input"
            >
              <option value="">Choisir le spot</option>
              {spots.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </FloatField>
        </div>
      </FormStep>

      <FormStep n={2} title="Qu’avez-vous vu ?" done={types.length > 0}>
        <CheckGrid label="Type de pollution" options={POLLUTIONS} value={types} onChange={setTypes} columns={4} />
        {errors.types && (
          <p role="alert" className="-mt-3 text-sm text-danger">
            {errors.types}
          </p>
        )}
      </FormStep>

      <FormStep n={3} title="Précisions" description="Facultatif, mais utile à Surfrider.">
        <Field label="Où exactement, quelle ampleur ?" htmlFor="report-comment" help="500 caractères au plus.">
          <textarea
            id="report-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={4}
            maxLength={500}
            placeholder="Nappe irisée à 50 m du bord, côté digue…"
            className="field h-auto min-h-28 py-3 leading-relaxed"
          />
        </Field>
      </FormStep>

      <OceanActions />

      <div className="flex flex-col-reverse items-stretch gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-muted">
          <span aria-hidden="true" className="text-danger">
            *
          </span>{" "}
          obligatoire
        </p>
        <Button type="submit" isPending={pending} className="group h-12 rounded-lg bg-ink px-5 font-medium text-canvas hover:opacity-90">
          Envoyer le signalement
          <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
        </Button>
      </div>
    </form>
  );
}
