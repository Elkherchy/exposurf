"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "@heroui/react";
import { Check, Droplets, Fish, Sailboat, Ship, Sun, Users, Waves } from "lucide-react";
import { PageHeader } from "@/components/PageShell";
import { VoiceLog } from "@/components/VoiceLog";
import { OceanActions } from "@/components/OceanActions";
import { EnableReminders } from "@/components/SessionReminders";
import { ACTIVITIES, CROWD_BUCKETS, CROWD_FIELDS, POLLUTIONS, PRODUCTS, SWALLOWED } from "@/lib/domain";
import { ecoGestures } from "@/lib/ocean";
import { ApiError, clearFinished, getFinished, getLastPrefs, postSession, setFinished, setLastPrefs, type FinishedSession } from "@/lib/outbox";
import { forgetQueuedDraft, getRemoteDrafts } from "@/lib/reminders";

type Crowd = Record<(typeof CROWD_FIELDS)[number]["id"], string | null>;
export interface QuickLogDraft { clientId: string; spotId: string; startedAt: string; endedAt: string; timingConfirmed: boolean; activity: string; crowd: Crowd; products: string[]; pollutions: string[]; swallowed: string | null; comment: string; tracking?: FinishedSession["tracking"] }
type Draft = QuickLogDraft;
const DRAFT = "es_quick_draft";
const ICONS = [Users, Waves, Fish, Ship, Sailboat];
const PRODUCT_ICONS: Record<string, string> = { sunscreen: "☀️", perfume: "🌸", moisturizer: "💧", makeup: "💄", fuel: "⛽", cigarette: "🚬", pesticides: "🌱", paint: "🎨", other: "＋" };
const POLLUTION_ICONS: Record<string, string> = { plastic: "🥤", foam: "🫧", smell: "👃", murky: "🌫️", oil: "🛢️", algae: "🌿", outfall: "🚰", dead_animals: "🐟", jellyfish: "🪼", floating_object: "🚽" };
const localDateTime = (iso: string) => { const date = new Date(iso); return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };

export function QuickSessionForm({ spots, defaultActivity, consentHealth }: { spots: { id: string; label: string }[]; defaultActivity: string; consentHealth: boolean }) {
  const router = useRouter();
  const requestedSession = useSearchParams().get("session");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loadError, setLoadError] = useState("");
  const [step, setStep] = useState(0);
  const [wet, setWet] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const pointer = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      let finished = getFinished();
      const prefs = getLastPrefs();
      let saved: Draft | null = null;
      try { saved = JSON.parse(localStorage.getItem(requestedSession ? `${DRAFT}_${requestedSession}` : DRAFT) ?? "null"); } catch { /* Brouillon absent. */ }
      if (requestedSession && finished?.clientId !== requestedSession) {
        try {
          const remote = (await getRemoteDrafts(requestedSession))[0];
          if (!remote) {
            const response = await fetch("/api/sessions", { cache: "no-store" });
            const list = response.ok ? await response.json() as { _id: string }[] : [];
            if (list.some((s) => s._id === requestedSession)) { router.replace(`/session/bilan/${encodeURIComponent(requestedSession)}`); return; }
            throw new Error("Cette session n’est plus disponible. Retrouvez vos sessions dans Mon espace.");
          }
          finished = { clientId: remote._id, spotId: remote.spotId, startedAt: remote.startedAt, endedAt: remote.endedAt, ...(remote.simulated ? { tracking: { source: "watch_demo" as const, waves: 0, paddleSeconds: 0, ridingSeconds: 0 } } : {}) };
          setFinished(finished);
        } catch (cause) {
          if (!saved || saved.clientId !== requestedSession) { if (active) setLoadError(cause instanceof Error ? cause.message : "Session inaccessible"); return; }
        }
      }
      const base: Draft = { clientId: finished?.clientId ?? crypto.randomUUID(), spotId: finished?.spotId ?? "", startedAt: finished?.startedAt ?? new Date(Date.now() - 90 * 60_000).toISOString(), endedAt: finished?.endedAt ?? new Date().toISOString(), timingConfirmed: Boolean(finished), activity: prefs.activity ?? defaultActivity, crowd: { swimmers: null, riders: null, fishingBoats: "0", leisureBoats: "0", sailBoats: "0" }, products: prefs.products ?? [], pollutions: [], swallowed: null, comment: "", tracking: finished?.tracking };
      if (active) { setDraft(saved && (!finished || saved.clientId === finished.clientId) ? saved : base); setWet(localStorage.getItem("es_wet") === "1"); }
    };
    void hydrate();
    return () => { active = false; };
  }, [defaultActivity, requestedSession, router]);
  useEffect(() => { if (draft) { localStorage.setItem(DRAFT, JSON.stringify(draft)); localStorage.setItem(`${DRAFT}_${draft.clientId}`, JSON.stringify(draft)); } }, [draft]);

  if (!draft) return loadError ? <div className="panel p-5"><p role="alert">{loadError}</p><Link href="/moi" className="mt-4 inline-block underline">Mon espace</Link></div> : <div className="h-96 animate-pulse rounded-xl bg-sunken" aria-hidden="true" />;
  const update = (patch: Partial<Draft>) => setDraft((current) => current ? { ...current, ...patch } : current);
  const toggle = (key: "products" | "pollutions", id: string) => update({ [key]: draft[key].includes(id) ? draft[key].filter((item) => item !== id) : [...draft[key], id] });
  const selectedSpot = spots.find((s) => s.id === draft.spotId);
  const elapsed = Math.round((Date.parse(draft.endedAt) - Date.parse(draft.startedAt)) / 60_000);

  function next() {
    if (!draft) return;
    if (step === 0 && (!draft.crowd.swimmers || !draft.crowd.riders)) { setError("Estimez les baigneurs et les pratiquants pour continuer."); return; }
    if (step === 1 && !draft.swallowed) { setError("Indiquez si vous avez bu la tasse."); return; }
    setError(""); setStep(Math.min(2, step + 1));
  }

  async function submit() {
    if (!draft || pending) return;
    if (!draft.spotId || !spots.some((s) => s.id === draft.spotId)) { setError("Choisissez votre spot dans les détails de session."); return; }
    if (!draft.timingConfirmed) { setError("Sans chronomètre, confirmez les horaires dans les détails de session."); return; }
    const ms = Date.parse(draft.endedAt) - Date.parse(draft.startedAt);
    if (!Number.isFinite(ms) || ms <= 0 || ms > 12 * 3600_000 || Date.parse(draft.endedAt) > Date.now() + 5 * 60_000) { setError("Vérifiez les horaires : durée entre 0 et 12 h, sans sortie dans le futur."); return; }
    if (!draft.crowd.swimmers || !draft.crowd.riders || !draft.swallowed) { setError("Complétez la fréquentation et la tasse avant l’envoi."); return; }
    setPending(true); setError("");
    try {
      const body = { ...draft, comment: draft.comment.trim() || undefined };
      const result = await postSession(body);
      setLastPrefs({ activity: draft.activity, products: draft.products });
      if (getFinished()?.clientId === draft.clientId) clearFinished();
      localStorage.removeItem(DRAFT);
      localStorage.removeItem(`${DRAFT}_${draft.clientId}`);
      forgetQueuedDraft(draft.clientId);
      if (result.status === "sent") {
        toast.success("Session partagée. Merci pour l’océan !");
        router.push(`/session/bilan/${encodeURIComponent((result.data as { id: string }).id)}`);
      } else { toast.info("Session conservée hors ligne", { description: "Elle sera envoyée au retour du réseau." }); router.push("/moi"); }
      router.refresh();
    } catch (cause) { setError(cause instanceof ApiError ? cause.message : "Envoi impossible. Votre brouillon est conservé."); }
    finally { setPending(false); }
  }

  return <div className={`quick-log mx-auto max-w-3xl ${wet ? "wet-mode" : ""}`}>
    <PageHeader title="À vous de jouer" lead="Trois cartes pour partager votre session. Le spot et les horaires sont déjà remplis si vous avez lancé le chrono." />
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-ink-muted">{selectedSpot?.label ?? "Spot à préciser"} · {elapsed > 0 ? `${elapsed} min` : "Horaires à vérifier"}{draft.tracking?.source === "watch_demo" ? " · montre simulée" : ""}</p>
      <button type="button" aria-pressed={wet} onClick={() => { setWet(!wet); localStorage.setItem("es_wet", wet ? "0" : "1"); }} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-line-strong px-4 text-sm"><Droplets aria-hidden="true" className="size-4" />Mains mouillées {wet ? "· activé" : ""}</button>
    </div>
    <VoiceLog spots={spots} onApply={(log, text) => {
      update({ ...(log.spotId ? { spotId: log.spotId } : {}), ...(log.durationMin ? { startedAt: new Date(Date.parse(draft.endedAt) - log.durationMin * 60_000).toISOString(), timingConfirmed: false } : {}), products: [...new Set([...draft.products, ...log.products])], pollutions: [...new Set([...draft.pollutions, ...log.pollutions])], crowd: { ...draft.crowd, ...(log.crowd ? { riders: log.crowd } : {}) }, comment: text.slice(0, 500) });
    }} />
    <details className="panel mb-5 p-4" open={!draft.spotId || !draft.timingConfirmed || undefined}>
      <summary className="min-h-8 cursor-pointer text-sm font-medium">Vérifier le spot et les horaires</summary>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm sm:col-span-2">Spot<select value={draft.spotId} onChange={(e) => update({ spotId: e.target.value })} className="field mt-2 w-full"><option value="">Choisir un spot</option>{spots.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        <label className="text-sm">Entrée<input type="datetime-local" value={localDateTime(draft.startedAt)} onChange={(e) => { if (e.target.value) update({ startedAt: new Date(e.target.value).toISOString(), timingConfirmed: false }); }} className="field mt-2 w-full" /></label>
        <label className="text-sm">Sortie<input type="datetime-local" value={localDateTime(draft.endedAt)} onChange={(e) => { if (e.target.value) update({ endedAt: new Date(e.target.value).toISOString(), timingConfirmed: false }); }} className="field mt-2 w-full" /></label>
        <label className="text-sm sm:col-span-2">Activité<select value={draft.activity} onChange={(e) => update({ activity: e.target.value })} className="field mt-2 w-full">{ACTIVITIES.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select></label>
      </div>
      {!draft.timingConfirmed && <div className="mt-4"><p className="mb-3 text-sm text-ink-muted">Sans chrono, les horaires proposés sont indicatifs : ajustez-les à votre session réelle.</p><button type="button" className="min-h-12 rounded-lg border border-line-strong px-4 text-sm" onClick={() => { update({ timingConfirmed: true }); setError(""); }}>Confirmer mes horaires</button></div>}
    </details>
    <div className="mb-3 flex gap-2" aria-label={`Carte ${step + 1} sur 3`}>{[0, 1, 2].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-line"}`} />)}</div>
    <article className="panel overflow-hidden" onPointerDown={(e) => { if (!(e.target as HTMLElement).closest("button,input,textarea,select,label")) pointer.current = { x: e.clientX, y: e.clientY }; }} onPointerUp={(e) => { const origin = pointer.current; pointer.current = null; if (!origin || Math.abs(e.clientY - origin.y) > 60) return; if (e.clientX - origin.x < -80) next(); else if (e.clientX - origin.x > 80) { setStep(Math.max(0, step - 1)); setError(""); } }} onPointerCancel={() => { pointer.current = null; }}>
      <header className="border-b border-line bg-primary/5 p-5 md:p-7"><p className="text-sm text-primary-ink">Carte {step + 1} / 3 · glissez ou utilisez les boutons</p><h2 className="mt-2 font-display text-2xl font-medium" aria-live="polite">{["Du monde à l’eau ?", "Sur votre peau, dans l’eau", "Un océan en bonne forme ?"][step]}</h2></header>
      <div className="space-y-6 p-5 md:p-7">
        {step === 0 && <><p className="text-sm text-ink-muted">Une estimation suffit. Les bateaux sont sur « 0 » : ajustez si nécessaire.</p>{CROWD_FIELDS.map((field, index) => { const Icon = ICONS[index]; return <fieldset key={field.id}><legend className="mb-3 flex items-center gap-2 text-sm font-medium"><Icon aria-hidden="true" className="size-5 text-primary-ink" />{field.label}</legend><div className="grid grid-cols-4 gap-2">{CROWD_BUCKETS.map((bucket) => <button type="button" key={bucket} aria-pressed={draft.crowd[field.id] === bucket} onClick={() => update({ crowd: { ...draft.crowd, [field.id]: bucket } })} className={`log-choice min-h-12 rounded-lg border text-base font-medium ${draft.crowd[field.id] === bucket ? "border-primary bg-primary/10 text-primary-ink" : "border-line-strong"}`}>{bucket.replace("-", "–")}</button>)}</div></fieldset>; })}</>}
        {step === 1 && <><p className="text-sm text-ink-muted">Touchez les produits utilisés. Vos derniers choix sont repris : vérifiez-les avant de continuer.</p><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{PRODUCTS.map((product) => <button type="button" key={product.id} aria-pressed={draft.products.includes(product.id)} onClick={() => toggle("products", product.id)} className={`log-choice flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border p-3 text-sm ${draft.products.includes(product.id) ? "border-primary bg-primary/10 text-primary-ink" : "border-line-strong"}`}><span aria-hidden="true" className="text-2xl">{PRODUCT_ICONS[product.id]}</span>{product.label}{draft.products.includes(product.id) && <Check aria-hidden="true" className="size-4" />}</button>)}</div><p className="flex gap-2 rounded-lg bg-primary/5 p-3 text-sm text-ink-muted"><Sun aria-hidden="true" className="size-5 shrink-0" />Votre protection solaire reste essentielle. Ces déclarations aident à documenter les usages ; elles ne permettent pas de certifier un produit « sans risque pour l’océan ».</p><fieldset><legend className="mb-3 font-medium">Avez-vous bu la tasse ?</legend><div className="grid grid-cols-3 gap-2">{SWALLOWED.map((s) => <button key={s.id} type="button" aria-pressed={draft.swallowed === s.id} onClick={() => update({ swallowed: s.id })} className={`log-choice min-h-12 rounded-lg border ${draft.swallowed === s.id ? "border-primary bg-primary/10 text-primary-ink" : "border-line-strong"}`}>{s.label}</button>)}</div></fieldset></>}
        {step === 2 && <><p className="text-sm text-ink-muted">Touchez ce que vous avez observé. Aucune sélection signifie « rien de particulier observé ».</p><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{POLLUTIONS.map((p) => <button key={p.id} type="button" aria-pressed={draft.pollutions.includes(p.id)} onClick={() => toggle("pollutions", p.id)} className={`log-choice flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border p-3 text-sm ${draft.pollutions.includes(p.id) ? "border-primary bg-primary/10 text-primary-ink" : "border-line-strong"}`}><span aria-hidden="true" className="text-2xl">{POLLUTION_ICONS[p.id]}</span>{p.label}</button>)}</div>{draft.pollutions.includes("floating_object") && <p role="status" className="rounded-lg bg-primary/5 p-3 text-sm">Une cuvette en pleine mer ? L’objet flottant non identifié a trouvé sa catégorie. Merci de le signaler !</p>}<label className="block text-sm font-medium">Un détail ? (facultatif)<textarea value={draft.comment} onChange={(e) => update({ comment: e.target.value })} maxLength={500} rows={3} className="field mt-2 w-full py-3" /></label><div className="rounded-xl border border-line p-4"><p className="font-medium">Éco-gestes : {ecoGestures(draft.products)} / 100</p><p className="mt-1 text-sm text-ink-muted">Barème ludique : 100 points, −25 par usage déclaré de carburant, cigarette, peinture ou pesticides. Ce score ne mesure ni la toxicité des produits ni la pureté de l’eau.</p></div></>}
      </div>
      {error && <p role="alert" className="px-5 pb-4 text-sm text-danger">{error}</p>}
      <footer className="flex items-center justify-between gap-3 border-t border-line p-5"><button type="button" disabled={step === 0 || pending} onClick={() => { setStep(step - 1); setError(""); }} className="min-h-12 rounded-lg border border-line-strong px-4 disabled:opacity-40">Précédent</button>{step < 2 ? <button type="button" onClick={next} className="min-h-12 rounded-lg bg-ink px-6 font-medium text-canvas">Suivant</button> : <button type="button" onClick={() => void submit()} disabled={pending} className="min-h-12 rounded-lg bg-ink px-5 font-medium text-canvas disabled:opacity-50">{pending ? "Envoi en cours…" : "Partager ma session"}</button>}</footer>
    </article>
    <div className="mt-5 flex flex-wrap items-center gap-4"><Link href="/moi" className="min-h-12 py-3 text-sm underline underline-offset-4">Terminer plus tard</Link><Link href="/session/fiche?detail=1" className="min-h-12 py-3 text-sm underline underline-offset-4">Fiche complète</Link><EnableReminders /></div>
    <p className="mt-2 text-sm text-ink-muted">Brouillon conservé sur cet appareil. Après synchronisation, les rappels push peuvent arriver même lorsque l’application est fermée. {consentHealth ? "Votre suivi santé à 24 h et 48 h est activé." : "Activez le suivi santé dans Mon espace pour recevoir les rappels à 24 h et 48 h."}</p>
    {draft.pollutions.length > 0 && <OceanActions />}
  </div>;
}
