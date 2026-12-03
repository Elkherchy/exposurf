import Link from "next/link";
import { ArrowRight, CloudRain, Compass, Droplets, MapPin, Megaphone, Sun, Thermometer, Timer, Video, Waves, Wind, type LucideIcon } from "lucide-react";
import type { SpotLive } from "@/lib/data";
import { compass } from "@/lib/forecast";
import { hourOf, num } from "@/lib/format";
import { LEVEL_COPY, safetyAlerts } from "@/lib/risk";
import { FlagMark } from "./Flag";
import { DocSection, DocsLayout, primaryButton, secondaryButton } from "./PageShell";
import { SpotList } from "./SpotList";
import { SpotPicker } from "./SpotPicker";
import { ResponsiveTable } from "./InteriorContent";
import { SwellChart } from "./SwellChart";
import { POLLUTIONS, labelOf } from "@/lib/domain";

const southmost = (items: SpotLive[], region: string) =>
  Math.min(...items.filter((i) => i.spot.region === region).map((i) => i.spot.lat));

/** Navigation regroupée sur ordinateur, sélecteur compact sur téléphone. */
function SpotNav({ items, activeId }: { items: SpotLive[]; activeId: string }) {
  const regions = [...new Set(items.map((item) => item.spot.region))].sort((a, b) => southmost(items, a) - southmost(items, b));
  return <>
    <SpotPicker activeId={activeId} items={regions.flatMap((region) => items.filter((item) => item.spot.region === region).map(({ spot }) => ({ id: spot._id, name: spot.name, region })))} />
    <nav aria-label="Spots suivis" className="interior-nav spot-nav-desktop">
      <p className="interior-nav-title"><MapPin aria-hidden="true" />Spots suivis<span>{items.length}</span></p>
      {regions.map((region) => <div key={region} className="spot-nav-region"><p>{region}</p><ul>
        {items.filter((item) => item.spot.region === region).map(({ spot, risk }) => <li key={spot._id}>
          <Link href={`/spots/${spot._id}`} aria-current={spot._id === activeId ? "page" : undefined}><FlagMark level={risk.level} size={13} /><span>{spot.name}</span></Link>
        </li>)}
      </ul></div>)}
    </nav>
  </>;
}

/** Jauge 0–100 avec les seuils des drapeaux. */
function RiskScale({ score }: { score: number }) {
  return (
    <div aria-hidden="true">
      <div className="relative h-2 overflow-hidden rounded-full">
        <div className="absolute inset-y-0 left-0 w-[30%] bg-flag-vert/70" />
        <div className="absolute inset-y-0 left-[30%] w-[30%] bg-flag-jaune/70" />
        <div className="absolute inset-y-0 right-0 left-[60%] bg-flag-violet/70" />
      </div>
      <div className="relative mt-1 h-4">
        <span
          className="absolute top-0 size-0 -translate-x-1/2 border-x-[6px] border-b-[7px] border-x-transparent border-b-ink"
          style={{ left: `${Math.min(99, Math.max(1, score))}%` }}
        />
      </div>
      <div className="flex justify-between font-mono text-[11px] text-ink-muted tabular">
        <span>0</span>
        <span>30</span>
        <span>60</span>
        <span>100</span>
      </div>
    </div>
  );
}

const SOURCES = [
  {
    name: "Open-Meteo Marine",
    href: "https://open-meteo.com/en/docs/marine-weather-api",
    data: "Houle, période, direction, température de l’eau, hauteur d’eau",
    resolution: "≈ 5 à 25 km",
    update: "Toutes les heures",
  },
  {
    name: "Open-Meteo Forecast",
    href: "https://open-meteo.com/en/docs",
    data: "Vent, pluie des 72 h, indice UV, air",
    resolution: "≈ 1 à 11 km",
    update: "Toutes les heures",
  },
  {
    name: "Qualité des sites de baignade",
    href: "https://www.data.gouv.fr/datasets/qualite-des-sites-de-baignade-1",
    data: "Classement officiel du site de baignade",
    resolution: "Site de baignade",
    update: "Annuelle, 4 ans glissants",
  },
  {
    name: "Signalements Écume",
    href: "/carte",
    data: "Pollutions vues par les surfeurs",
    resolution: "Spot",
    update: "En continu, pris en compte 48 h",
  },
];

export function SpotDashboard({ live, all, intro, children }: { live: SpotLive; all: SpotLive[]; intro?: "home" | "spot"; children?: React.ReactNode }) {
  const { spot, conditions: c, risk } = live;
  const copy = LEVEL_COPY[risk.level];
  const alerts = safetyAlerts({ uvMax: c?.uvMax ?? null, seaTemperature: c?.seaTemperature ?? null });

  const cells: [string, string, string, LucideIcon][] = [
    ["Houle", num(c?.waveHeight ?? null), "m", Waves],
    ["Période", num(c?.wavePeriod ?? null, 0), "s", Timer],
    ["Direction", c ? compass(c.waveDirection) || "–" : "–", "", Compass],
    ["Eau", num(c?.seaTemperature ?? null), "°C", Droplets],
    [`Vent ${c ? compass(c.windDirection) : ""}`.trim(), num(c?.windSpeed ?? null, 0), "km/h", Wind],
    ["Pluie 72 h", num(c?.rain72h ?? null), "mm", CloudRain],
    ["UV max", num(c?.uvMax ?? null), "", Sun],
    ["Air", num(c?.airTemperature ?? null, 0), "°C", Thermometer],
  ];

  return (
    <DocsLayout sidebar={<SpotNav items={all} activeId={spot._id} />}>
      <DocSection
        id="conditions"
        title={intro === "home" ? `Conditions actuelles à ${spot.name}` : "Conditions actuelles"}
        description={`${spot.city}, ${spot.region}.${c ? ` Prévisions de ${hourOf(c.hour)}.` : ""}`}
        actions={
          <>
            <Link href={`/session?spot=${spot._id}`} className={primaryButton}>
              Démarrer une session
              <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
            <Link href={`/signaler?spot=${spot._id}`} className={secondaryButton}>
              <Megaphone aria-hidden="true" className="size-4" />
              Signaler
            </Link>
            {spot.webcam && (
              <a href={spot.webcam.url} target="_blank" rel="noopener noreferrer" className={secondaryButton} title={`${spot.webcam.label}, sur ${spot.webcam.source}`}>
                <Video aria-hidden="true" className="size-4" />
                Webcam
                <span className="sr-only">
                  {" "}
                  : {spot.webcam.label}, sur {spot.webcam.source} (nouvel onglet)
                </span>
              </a>
            )}
          </>
        }
      >
        {live.communityAlert && <div role="status" className="mb-3 rounded-xl border border-flag-jaune/60 bg-flag-jaune/10 p-4"><p className="font-medium">Alerte de la communauté · {live.communityAlert.contributors} contributeurs</p><p className="mt-1 text-sm">{live.communityAlert.types.map((type) => labelOf(POLLUTIONS, type)).join(", ")}. Observations des 12 dernières heures, non vérifiées par une analyse d’eau.</p></div>}
        <div className="spot-status" data-level={risk.level}>
          <span className="mt-0.5 text-ink">
            <FlagMark level={risk.level} size={20} />
          </span>
          <p className="text-sm leading-relaxed">
            <span className="font-medium">{copy.title}.</span>{" "}
            <span className="text-ink-muted">
              {risk.factors[0] ? `${risk.factors[0].label}. ` : ""}
              {copy.hint}
            </span>
          </p>
        </div>

        {alerts.length > 0 && (
          <ul className="mt-2 grid gap-2 md:grid-cols-2">
            {alerts.map((a) => (
              <li key={a.id} className="flex items-start gap-3 rounded-lg border border-flag-jaune/50 bg-flag-jaune/10 p-4 text-sm">
                {a.id === "uv" ? (
                  <Sun aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
                ) : (
                  <Thermometer aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
                )}
                <span>
                  <span className="font-medium">{a.title}.</span> <span className="text-ink-muted">{a.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        )}

        {spot.webcam && (
          <p className="spot-webcam-note">
            Webcam : {spot.webcam.label}, sur{" "}
            <a href={spot.webcam.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-ink">
              {spot.webcam.source}
            </a>
            .
          </p>
        )}

        <dl className="spot-metrics">
          {cells.map(([label, value, unit, Icon]) => (
            <div key={label} className="spot-metric">
              <dt><Icon aria-hidden="true" />{label}</dt>
              <dd>{value}{unit && value !== "–" && <span>{unit}</span>}</dd>
            </div>
          ))}
        </dl>
      </DocSection>

      <DocSection
        id="houle"
        title="Houle des 24 prochaines heures"
        description={
          c?.nextTide
            ? `Marée ${c.nextTide.kind} vers ${hourOf(c.nextTide.time)} (hauteur indicative, pas pour la navigation).`
            : "Survolez la courbe pour lire chaque heure."
        }
      >
        <div className="spot-chart">
          {c ? (
            <>
              <div className="md:hidden">
                <SwellChart points={c.swell} tone="canvas-compact" />
              </div>
              <div className="hidden md:block">
                <SwellChart points={c.swell} tone="canvas" />
              </div>
            </>
          ) : (
            <p className="p-4 text-sm text-ink-muted">Prévisions indisponibles pour le moment.</p>
          )}
        </div>
      </DocSection>

      <DocSection id="risque" title="Niveau de risque" description="Drapeau vert sous 30, jaune de 30 à 59, violet à partir de 60.">
        <div className="spot-risk-grid grid overflow-hidden md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="flex flex-col justify-between gap-6 border-b border-line p-5 md:border-r md:border-b-0">
            <div>
              <p className="text-sm text-ink-muted">Indice</p>
              <p className="mt-1 text-[2.25rem] leading-none font-medium tracking-[-0.02em] tabular">
                {risk.score}
                <span className="ml-1 font-mono text-sm font-normal text-ink-muted">/100</span>
              </p>
            </div>
            <RiskScale score={risk.score} />
          </div>
          <div className="flex flex-col">
            {risk.factors.length === 0 ? (
              <p className="p-5 text-sm text-ink-muted">
                Aucun facteur de risque connu : temps sec, eau classée excellente et aucun signalement récent.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {risk.factors.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
                    <span>{f.label}</span>
                    <span className="font-mono tabular">+{f.points}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-auto border-t border-line bg-sunken/60 px-5 py-3.5 text-sm text-ink-muted">
              Classement officiel du site « {spot.qsb.site.toLowerCase()} » : {spot.qsb.quality ?? "non classé"}. La pluie peut
              faire déborder les réseaux d’eaux usées vers la mer pendant 48 à 72 h.
            </p>
          </div>
        </div>
      </DocSection>

      <DocSection id="spots" title="Tous les spots" description={`${all.length} spots suivis, du Pays basque à la Manche.`}>
        <SpotList items={all.filter((i) => i.spot._id !== spot._id)} />
      </DocSection>

      <DocSection id="sources" title="Sources de données" description="Écume croise des prévisions ouvertes, un classement officiel et les observations des surfeurs.">
        <ResponsiveTable caption="Sources des conditions du spot" head={["Source", "Données", "Résolution", "Mise à jour"]}
          rows={SOURCES.map((source) => [
            source.href.startsWith("http") ? <a key={source.href} href={source.href} target="_blank" rel="noopener noreferrer">{source.name}<span className="sr-only"> (nouvel onglet)</span></a> : <Link key={source.href} href={source.href}>{source.name}</Link>,
            source.data, source.resolution, source.update,
          ])}
        />
      </DocSection>
      {children}
    </DocsLayout>
  );
}
