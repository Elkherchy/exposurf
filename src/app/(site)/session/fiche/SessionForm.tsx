"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, toast } from "@heroui/react";
import { ArrowRight, CheckCircle2, ChevronDown, Clock3, MapPin } from "lucide-react";
import { PageHeader } from "@/components/PageShell";
import { Choices } from "@/components/Choices";
import { CheckGrid, Field, FloatField, FormStep, Segmented } from "@/components/form";
import { ACTIVITIES, CROWD_BUCKETS, CROWD_FIELDS, POLLUTIONS, PRODUCTS, SWALLOWED, type SessionDoc } from "@/lib/domain";
import { duration } from "@/lib/format";
import { ApiError, clearFinished, getFinished, getLastPrefs, postSession, setLastPrefs } from "@/lib/outbox";
import { QuickSessionForm, type QuickLogDraft } from "./QuickSessionForm";
import { forgetQueuedDraft } from "@/lib/reminders";

type Crowd = Record<(typeof CROWD_FIELDS)[number]["id"], string | null>;

const BUCKET_OPTIONS = CROWD_BUCKETS.map((b) => ({ id: b, label: b === "20+" ? "20+" : b.replace("-", "–") }));
const REQUIRED_CROWD = new Set(["swimmers", "riders"]);

const pad = (n: number) => String(n).padStart(2, "0");
const toDateInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toTimeInput = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const isInFuture = (d: Date) => d.getTime() > Date.now() + 5 * 60_000;

type SessionFormProps = { spots: { id: string; label: string }[]; defaultActivity: string; consentHealth: boolean };

export function SessionForm(props: SessionFormProps) {
  const params = useSearchParams();
  return params.get("passee") === "1" || params.get("detail") === "1" ? <FullSessionForm {...props} /> : <QuickSessionForm {...props} />;
}

function FullSessionForm({ spots, defaultActivity }: SessionFormProps) {
  const router = useRouter();
  // « Saisir une session passée » : on ignore la session du chrono et on part d'une fiche vierge.
  const pastEntry = useSearchParams().get("passee") === "1";
  const [ready, setReady] = useState(false);
  const [clientId, setClientId] = useState("");
  const [fromChrono, setFromChrono] = useState(false);
  const [tracking, setTracking] = useState<SessionDoc["tracking"]>();

  const [spotId, setSpotId] = useState("");
  const [date, setDate] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [activity, setActivity] = useState(defaultActivity);
  const [crowd, setCrowd] = useState<Crowd>({
    swimmers: null,
    riders: null,
    fishingBoats: "0",
    leisureBoats: "0",
    sailBoats: "0",
  });
  const [products, setProducts] = useState<string[]>([]);
  const [pollutions, setPollutions] = useState<string[]>([]);
  const [swallowed, setSwallowed] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  useEffect(() => {
    // Préremplissage depuis le chronomètre et les choix de la dernière session (stockage local).
    const finished = pastEntry ? null : getFinished();
    const prefs = getLastPrefs();
    let saved: QuickLogDraft | null = null;
    try { if (!pastEntry) saved = JSON.parse(localStorage.getItem("es_quick_draft") ?? "null"); } catch { /* Aucun brouillon. */ }
    if (saved && finished && saved.clientId !== finished.clientId) saved = null;
    const startDate = saved ? new Date(saved.startedAt) : finished ? new Date(finished.startedAt) : new Date(Date.now() - 2 * 3600_000);
    const endDate = saved ? new Date(saved.endedAt) : finished ? new Date(finished.endedAt) : new Date(startDate.getTime() + 90 * 60_000);
    /* eslint-disable react-hooks/set-state-in-effect */
    setClientId(saved?.clientId ?? finished?.clientId ?? crypto.randomUUID());
    setFromChrono(Boolean(finished));
    setTracking(saved?.tracking ?? finished?.tracking);
    setSpotId(saved?.spotId ?? finished?.spotId ?? "");
    setDate(toDateInput(startDate));
    setStart(toTimeInput(startDate));
    setEnd(toTimeInput(endDate));
    if (prefs.activity) setActivity(prefs.activity);
    if (prefs.products) setProducts(prefs.products);
    if (saved) { setActivity(saved.activity); setCrowd(saved.crowd); setProducts(saved.products); setPollutions(saved.pollutions); setSwallowed(saved.swallowed); setComment(saved.comment); }
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [pastEntry]);

  const startedAt = date && start ? new Date(`${date}T${start}`) : null;
  let endedAt = date && end ? new Date(`${date}T${end}`) : null;
  if (startedAt && endedAt && endedAt <= startedAt) endedAt = new Date(endedAt.getTime() + 24 * 3600_000); // session à cheval sur minuit
  const minutes = startedAt && endedAt ? Math.round((endedAt.getTime() - startedAt.getTime()) / 60_000) : 0;
  const timeOk = minutes > 0 && minutes <= 12 * 60;

  const missing = [!spotId, !timeOk, !crowd.swimmers, !crowd.riders, !swallowed].filter(Boolean).length;
  const boats = CROWD_FIELDS.filter((f) => !REQUIRED_CROWD.has(f.id) && crowd[f.id] && crowd[f.id] !== "0");
  const boatSummary = boats.length
    ? boats.map((f) => `${f.label.replace("Bateaux ", "")} ${crowd[f.id]}`).join(", ")
    : "aucun (à préciser si besoin)";
  const spotLabel = spots.find((s) => s.id === spotId)?.label;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const local: Record<string, string> = {};
    if (!spotId) local.spotId = "Choisissez le spot.";
    if (!startedAt || !endedAt || minutes <= 0) local.time = "Indiquez l’heure d’entrée et de sortie.";
    else if (minutes > 12 * 60) local.time = "Une session dure au plus 12 h.";
    else if (isInFuture(endedAt)) local.time = "La sortie de l’eau ne peut pas être dans le futur.";
    if (!crowd.swimmers) local.swimmers = "Une estimation suffit.";
    if (!crowd.riders) local.riders = "Une estimation suffit.";
    if (!swallowed) local.swallowed = "Choisissez une réponse.";
    setErrors(local);
    if (Object.keys(local).length) {
      toast.warning("Il manque quelques réponses", { description: Object.values(local)[0] });
      return;
    }

    setPending(true);
    const body = {
      clientId,
      spotId,
      activity,
      startedAt: startedAt!.toISOString(),
      endedAt: endedAt!.toISOString(),
      crowd,
      products,
      pollutions,
      swallowed,
      comment: comment.trim() || undefined,
      tracking,
    };
    try {
      const result = await postSession(body);
      setLastPrefs({ activity, products });
      forgetQueuedDraft(clientId);
      if (!pastEntry) clearFinished();
      if (!pastEntry) localStorage.removeItem("es_quick_draft");
      localStorage.removeItem(`es_quick_draft_${clientId}`);
      if (result.status === "sent") {
        const data = result.data as { id: string };
        toast.success("Session enregistrée", { description: "Merci : la fiche est partie à Surfrider." });
        router.push(`/session/bilan/${encodeURIComponent(data.id)}`);
      } else {
        toast.warning("Pas de réseau", {
          description: "Session gardée sur ce téléphone. Elle partira dès le retour du réseau.",
        });
        router.push("/moi");
      }
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError) {
        toast.danger(error.message, { description: error.details?.[0]?.message });
      } else {
        toast.danger("Session non enregistrée", { description: "Réessayez dans un instant." });
      }
    } finally {
      setPending(false);
    }
  }

  if (!ready) return <div aria-hidden="true" className="h-[40rem] animate-pulse rounded-2xl bg-ink/[0.06]" />;

  const status =
    missing === 0 ? (
      <span className="flex items-center gap-1.5 text-flag-vert">
        <CheckCircle2 aria-hidden="true" className="size-4" />
        Prête à envoyer
      </span>
    ) : (
      <span>
        {missing} réponse{missing > 1 ? "s" : ""} obligatoire{missing > 1 ? "s" : ""} à compléter
      </span>
    );

  return (
    <div>
      <PageHeader
        back={{ href: "/session", label: pastEntry ? "Retour" : "Retour à la session" }}
        title={pastEntry ? "Session passée" : "Fiche de session"}
        lead="30 secondes pour Surfrider. Seuls le spot, l’horaire, la fréquentation et la tasse sont obligatoires."
        actions={
          <ul className="flex flex-wrap gap-2 text-sm">
            <li className="flex h-10 items-center gap-2 rounded-lg border border-line px-3">
              <MapPin aria-hidden="true" className="size-4 text-ink-muted" />
              <span className={spotLabel ? "text-ink" : "text-ink-muted"}>{spotLabel ?? "Spot à choisir"}</span>
            </li>
            <li className="flex h-10 items-center gap-2 rounded-lg border border-line px-3">
              <Clock3 aria-hidden="true" className="size-4 text-ink-muted" />
              <span className="font-mono text-xs tabular">{timeOk ? duration(minutes) : "–"}</span>
              {fromChrono && <span className="text-xs text-ink-muted">chrono</span>}
            </li>
          </ul>
        }
      />

      <form onSubmit={submit} noValidate className="panel flex flex-col gap-10 p-5 md:p-8" aria-describedby="form-status">
        <FormStep n={1} title="Votre session" done={Boolean(spotId) && timeOk}>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[2fr_1.3fr_1fr_1fr]">
            <FloatField label="Spot" htmlFor="spot" required error={errors.spotId} className="md:col-span-2 xl:col-span-1">
              <select
                id="spot"
                value={spotId}
                onChange={(e) => setSpotId(e.target.value)}
                aria-invalid={Boolean(errors.spotId)}
                aria-describedby={errors.spotId ? "spot-error" : undefined}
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
            <FloatField label="Jour" htmlFor="date" required className="md:col-span-2 xl:col-span-1">
              <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="float-input" />
            </FloatField>
            <FloatField label="Entrée dans l’eau" htmlFor="start" required invalid={Boolean(errors.time)}>
              <input id="start" type="time" value={start} onChange={(e) => setStart(e.target.value)} className="float-input" />
            </FloatField>
            <FloatField label="Sortie de l’eau" htmlFor="end" required invalid={Boolean(errors.time)}>
              <input id="end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} className="float-input" />
            </FloatField>
          </div>
          {errors.time && (
            <p role="alert" className="-mt-3 text-sm text-danger">
              {errors.time}
            </p>
          )}
          <Choices label="Activité" options={ACTIVITIES} value={activity} onChange={setActivity} />
        </FormStep>

        <FormStep
          n={2}
          title="Autour de vous"
          description="Une estimation à la louche suffit."
          done={Boolean(crowd.swimmers && crowd.riders)}
        >
          <div className="grid gap-x-12 gap-y-4 xl:grid-cols-2">
            {CROWD_FIELDS.filter((field) => REQUIRED_CROWD.has(field.id)).map((field) => (
              <Segmented
                key={field.id}
                label={field.label}
                required
                options={BUCKET_OPTIONS}
                value={crowd[field.id]}
                onChange={(v) => setCrowd((c) => ({ ...c, [field.id]: v }))}
                error={errors[field.id]}
              />
            ))}
          </div>
          {/* Les bateaux comptent pour Surfrider mais sont souvent absents : repliés, « 0 » par défaut. */}
          <details className="group rounded-xl border border-line">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm [&::-webkit-details-marker]:hidden">
              <span>
                <span className="font-medium text-ink">Bateaux</span>
                <span className="ml-2 text-ink-muted">{boatSummary}</span>
              </span>
              <ChevronDown aria-hidden="true" className="size-4 text-ink-muted transition-transform group-open:rotate-180" />
            </summary>
            <div className="grid gap-x-12 gap-y-4 border-t border-line px-4 pt-4 pb-5 xl:grid-cols-2">
              {CROWD_FIELDS.filter((field) => !REQUIRED_CROWD.has(field.id)).map((field) => (
                <Segmented
                  key={field.id}
                  label={field.label}
                  options={BUCKET_OPTIONS}
                  value={crowd[field.id]}
                  onChange={(v) => setCrowd((c) => ({ ...c, [field.id]: v }))}
                  error={errors[field.id]}
                />
              ))}
            </div>
          </details>
        </FormStep>

        <FormStep n={3} title="Sur votre peau, dans l’eau" done={Boolean(swallowed)}>
          <CheckGrid
            label="Produits utilisés dans la journée"
            options={PRODUCTS}
            value={products}
            onChange={setProducts}
            columns={3}
            description="Gardés en mémoire pour la prochaine fois."
          />
          <div className="xl:w-1/2 xl:pr-6">
            <Segmented
              label="Avez-vous bu la tasse ?"
              required
              options={SWALLOWED}
              value={swallowed}
              onChange={setSwallowed}
              error={errors.swallowed}
            />
          </div>
        </FormStep>

        <FormStep n={4} title="Ce que vous avez vu" description="Facultatif. Rien de coché : rien de particulier.">
          <details className="group rounded-xl border border-line" open={pollutions.length > 0 || comment.length > 0}>
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm [&::-webkit-details-marker]:hidden">
              <span className="font-medium text-ink">
                {pollutions.length > 0
                  ? `${pollutions.length} pollution${pollutions.length > 1 ? "s" : ""} cochée${pollutions.length > 1 ? "s" : ""}`
                  : "J’ai vu une pollution ou quelque chose d’inhabituel"}
              </span>
              <ChevronDown aria-hidden="true" className="size-4 text-ink-muted transition-transform group-open:rotate-180" />
            </summary>
            <div className="flex flex-col gap-6 border-t border-line px-4 pt-4 pb-5">
              <CheckGrid label="Pollution visible" options={POLLUTIONS} value={pollutions} onChange={setPollutions} columns={4} />
              <Field label="Un détail à ajouter" htmlFor="comment" help="500 caractères au plus.">
                <textarea
                  id="comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="Mousse brune près de l’émissaire, côté nord…"
                  className="field h-auto min-h-24 py-3 leading-relaxed"
                />
              </Field>
            </div>
          </details>
        </FormStep>

        {/* Barre d'envoi : collée en bas sur mobile, en pied de panneau sur ordinateur */}
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-canvas/90 px-4 pt-3 backdrop-blur-md md:static md:border-t md:bg-transparent md:px-0 md:pt-6 md:pb-0 md:backdrop-blur-none">
          <div className="flex items-center justify-between gap-4">
            <p id="form-status" className="text-sm text-ink-muted" aria-live="polite">
              {status}
            </p>
            <Button
              type="submit"
              isPending={pending}
              className="group h-11 shrink-0 rounded-lg bg-ink px-5 font-medium text-canvas hover:opacity-90"
            >
              Enregistrer la session
              <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
