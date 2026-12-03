"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, toast } from "@heroui/react";
import { ArrowRight, Check, LocateFixed } from "lucide-react";
import { HeroTitle } from "@/components/Motion";
import { PageHeader } from "@/components/PageShell";
import { clearActive, getActive, getFinished, setActive, setFinished, type ActiveSession } from "@/lib/outbox";
import { watchDemo } from "@/lib/ocean";
import { saveRemoteSession } from "@/lib/reminders";

interface SpotOption {
  id: string;
  name: string;
  city: string;
  lat: number;
  lon: number;
}

const toRad = (d: number) => (d * Math.PI) / 180;
function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const h =
    Math.sin(toRad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(toRad(b.lon - a.lon) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

function chrono(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};

export function SessionTracker({ spots, initialSpot }: { spots: SpotOption[]; initialSpot: string | null }) {
  const router = useRouter();
  const [active, setActiveState] = useState<ActiveSession | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [spotId, setSpotId] = useState<string | null>(initialSpot ?? null);
  const [position, setPosition] = useState<{ lat: number; lon: number } | null>(null);
  const [locating, setLocating] = useState<"idle" | "pending" | "denied">("idle");
  const [now, setNow] = useState(() => Date.now());
  const [watchMode, setWatchMode] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const hasUnfiled = useSyncExternalStore(subscribe, () => getFinished() !== null, () => false);

  useEffect(() => {
    // Lecture du stockage local après le montage (inaccessible côté serveur).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveState(getActive());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!active) return;
    // GreenSkill : l'affichage n'est rafraîchi que si l'onglet est visible ; l'heure de départ reste la référence.
    const tick = () => {
      if (!document.hidden) setNow(Date.now());
    };
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [active]);

  const ordered = useMemo(() => {
    if (!position) return spots.map((s) => ({ ...s, distance: null as number | null }));
    return spots.map((s) => ({ ...s, distance: km(position, s) })).sort((a, b) => a.distance! - b.distance!);
  }, [spots, position]);

  function locate() {
    if (!("geolocation" in navigator)) return setLocating("denied");
    setLocating("pending");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const here = { lat: coords.latitude, lon: coords.longitude };
        setPosition(here);
        const nearest = [...spots].sort((a, b) => km(here, a) - km(here, b))[0];
        if (nearest) setSpotId(nearest.id);
        setLocating("idle");
      },
      () => setLocating("denied"),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600_000 },
    );
  }

  function start() {
    if (!spotId || getFinished()) return;
    const session: ActiveSession = { clientId: crypto.randomUUID(), spotId, startedAt: new Date().toISOString(), ...(watchMode ? { tracking: watchDemo(0) } : {}) };
    setActive(session);
    setActiveState(session);
    setNow(Date.now());
    // Le chrono démarre immédiatement. Les prévisions sont ajoutées sans bloquer l'entrée dans l'eau.
    void fetch(`/api/conditions?spot=${encodeURIComponent(spotId)}`).then((r) => r.ok ? r.json() : null).then((data) => {
      const current = getActive();
      if (data?.conditions && current?.clientId === session.clientId) {
        const saved = { ...current, conditions: data.conditions };
        setActive(saved); setActiveState(saved);
      }
    }).catch(() => { /* Hors ligne : les horaires et le spot restent sauvegardés. */ });
  }

  async function stop() {
    if (!active || finishing) return;
    setFinishing(true);
    const endedAt = new Date().toISOString();
    const finished = { ...active, endedAt, ...(active.tracking?.source === "watch_demo" ? { tracking: watchDemo((Date.parse(endedAt) - Date.parse(active.startedAt)) / 1000) } : {}) };
    setFinished(finished);
    clearActive();
    const saved = await saveRemoteSession(finished);
    if (!saved) toast.info("Session conservée sur cet appareil", { description: "Les rappels push seront planifiés lorsque la session aura été synchronisée avec le serveur." });
    router.push("/session/fiche");
  }

  const [confirmCancel, setConfirmCancel] = useState(false);

  function cancel() {
    clearActive();
    setActiveState(null);
    setConfirmCancel(false);
  }

  if (!hydrated) return <div className="h-[28rem] animate-pulse rounded-2xl bg-ink/[0.06]" aria-hidden="true" />;

  if (active) {
    const spot = spots.find((s) => s.id === active.spotId);
    const started = new Date(active.startedAt);
    return (
      <section
        aria-labelledby="live-title"
        className="stage relative isolate mx-auto flex min-h-[calc(100dvh-11rem)] max-w-3xl flex-col overflow-hidden p-6 md:min-h-[36rem] md:p-10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 -z-10 size-96 -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,hsl(211_64%_45%/0.3),transparent)]"
        />
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-xs text-on-stage-muted">
            <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-flag-vert" />
            Session en cours
          </span>
          <span className="font-mono text-xs text-on-stage-muted">
            depuis {started.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", "h")}
          </span>
        </div>
        <HeroTitle
          id="live-title"
          text={spot?.name ?? "Spot inconnu"}
          className="mt-8 font-display text-[2.5rem] leading-[1] font-medium tracking-display md:text-[3.5rem]"
        />
        <p className="mt-2 text-sm text-on-stage-muted">{spot?.city}</p>

        <div className="my-auto py-12 text-center">
          <p className="font-mono text-[4.25rem] leading-none tracking-tight tabular md:text-[7rem]" aria-live="off">
            {chrono(now - started.getTime())}
          </p>
          <p className="mt-3 text-sm text-on-stage-muted">Temps dans l’eau</p>
          {active.conditions && <p className="mt-3 text-sm text-on-stage-muted">Conditions capturées au départ · houle {active.conditions.waveHeight ?? "—"} m · vent {active.conditions.windSpeed ?? "—"} km/h</p>}
          {active.tracking?.source === "watch_demo" && (() => {
            const telemetry = watchDemo((now - started.getTime()) / 1000);
            return <div className="mt-6 rounded-xl border border-white/20 p-4"><p className="text-sm font-medium">Montre · simulation de démonstration</p><p className="mt-2 text-lg">{telemetry.phase} · {telemetry.waves} vague(s)</p><p className="mt-1 text-sm text-on-stage-muted">Rame {telemetry.paddleSeconds} s · glisse {telemetry.ridingSeconds} s</p><p className="mt-2 text-sm text-on-stage-muted">Aucun capteur connecté. Cette session sera marquée comme donnée de démo.</p></div>;
          })()}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <Button onPress={() => void stop()} isPending={finishing} className="group h-14 flex-1 rounded-lg bg-on-stage text-lg font-medium text-stage hover:opacity-90">
            Je sors de l’eau
            <ArrowRight aria-hidden="true" className="size-5 transition-transform duration-300 group-hover:translate-x-0.5" />
          </Button>
          {confirmCancel ? (
            <div role="alertdialog" aria-label="Annuler la session" className="flex flex-1 items-center gap-2 sm:flex-none">
              <button
                type="button"
                onClick={cancel}
                className="h-14 flex-1 rounded-lg border border-[#f19a92]/60 px-5 text-sm font-medium text-[#f19a92] transition-colors hover:bg-[#f19a92]/10 sm:flex-none"
              >
                Oui, annuler
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className="h-14 flex-1 rounded-lg border border-white/15 px-5 text-sm font-medium text-on-stage transition-colors hover:border-white/35 sm:flex-none"
              >
                Continuer
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmCancel(true)}
              className="h-14 rounded-lg border border-white/15 px-6 text-sm font-medium text-on-stage-muted transition-colors hover:border-white/35 hover:text-on-stage"
            >
              Annuler la session
            </button>
          )}
        </div>
      </section>
    );
  }

  const selected = spots.find((s) => s.id === spotId);

  return (
    <div>
      <PageHeader
        eyebrow="Préparer sa sortie"
        title="Nouvelle session"
        lead="Choisissez le spot, puis lancez le chrono au moment d’entrer dans l’eau."
        actions={
          <Button
            variant="outline"
            onPress={locate}
            isPending={locating === "pending"}
            className="h-11 rounded-lg border-line-strong px-4 text-sm font-medium text-ink"
          >
            <LocateFixed aria-hidden="true" className="size-4" />
            Spot le plus proche
          </Button>
        }
      />

      {hasUnfiled && (
        <Link
          href="/session/fiche"
          className="panel group mb-6 flex items-center justify-between gap-4 border-primary/40 p-4 transition-colors hover:border-primary"
        >
          <span>
            <span className="block font-medium">Une session terminée attend sa fiche</span>
            <span className="block text-sm text-ink-muted">Complétez les trois cartes avant de lancer une nouvelle session.</span>
          </span>
          <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-primary-ink transition-transform duration-300 group-hover:translate-x-0.5" />
        </Link>
      )}
      {locating === "denied" && (
        <p role="status" className="mb-4 text-sm text-ink-muted">
          Position indisponible : choisissez le spot dans la liste.
        </p>
      )}

      <fieldset>
        <legend className="mb-3 text-sm font-medium text-ink">
          Spot
          {position && <span className="ml-2 font-normal text-ink-muted">triés par distance</span>}
        </legend>
        <div className="panel grid gap-px overflow-hidden bg-line sm:grid-cols-2 xl:grid-cols-3">
          {ordered.map((s, i) => {
            const checked = spotId === s.id;
            const last = i === ordered.length - 1;
            const r2 = ordered.length % 2;
            const r3 = ordered.length % 3;
            const span = last ? `${r2 === 1 ? "sm:col-span-2" : ""} ${r3 === 1 ? "xl:col-span-3" : r3 === 2 ? "xl:col-span-2" : "xl:col-span-1"}` : "";
            return (
              <label
                key={s.id}
                className={`relative flex min-h-16 cursor-pointer items-center gap-4 px-5 py-4 transition-colors has-focus-visible:z-10 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-primary ${
                  checked ? "bg-primary/[0.07]" : "bg-card hover:bg-sunken/70"
                } ${span}`}
              >
                <input type="radio" name="spot" value={s.id} checked={checked} onChange={() => setSpotId(s.id)} className="sr-only" />
                <span
                  aria-hidden="true"
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    checked ? "border-primary bg-primary text-white" : "border-line-strong"
                  }`}
                >
                  {checked && <Check className="size-3" strokeWidth={3} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink">{s.name}</span>
                  <span className="block text-sm text-ink-muted">{s.city}</span>
                </span>
                {s.distance !== null && (
                  <span className="font-mono text-xs text-ink-muted tabular">
                    {s.distance < 10 ? s.distance.toFixed(1).replace(".", ",") : Math.round(s.distance)} km
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      <label className="panel mt-5 flex min-h-16 cursor-pointer items-center gap-3 p-4"><input type="checkbox" checked={watchMode} onChange={(e) => setWatchMode(e.target.checked)} className="size-5 accent-primary" /><span><span className="block font-medium">Essayer le mode montre</span><span className="block text-sm text-ink-muted">Simulation rame / glisse pour la démo. Aucun appareil connecté.</span></span></label>

      <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 mt-6 md:static">
        <div className="panel flex items-center justify-between gap-4 p-3 pl-5 shadow-[var(--shadow-lg)] md:border-0 md:bg-transparent md:p-0 md:shadow-none">
          <p className="min-w-0 truncate text-sm text-ink-muted">
            {selected ? (
              <>
                <span className="text-ink">{selected.name}</span>
                <span className="hidden sm:inline">, {selected.city}</span>
              </>
            ) : (
              "Aucun spot choisi"
            )}
          </p>
          <Button
            onPress={start}
            isDisabled={!spotId || hasUnfiled}
            className="group h-12 shrink-0 rounded-lg bg-ink px-5 font-medium text-canvas hover:opacity-90"
          >
            Je vais à l’eau
            <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
          </Button>
        </div>
      </div>
      <p className="mt-6 text-center text-sm text-ink-muted md:text-left">
        Chrono oublié ?{" "}
        <Link href="/session/fiche?passee=1" className="font-medium text-ink underline underline-offset-4 hover:text-primary-ink">
          Saisir une session passée
        </Link>
      </p>
    </div>
  );
}
