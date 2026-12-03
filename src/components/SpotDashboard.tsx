import Link from "next/link";
import { ArrowRight, ArrowUpRight, Megaphone, Sun, Thermometer, Video } from "lucide-react";
import type { SpotLive } from "@/lib/data";
import { compass } from "@/lib/forecast";
import { hourOf, num } from "@/lib/format";
import { LEVEL_COPY, safetyAlerts } from "@/lib/risk";
import { FlagMark } from "./Flag";
import { DocSection, DocsLayout, primaryButton, secondaryButton } from "./PageShell";
import { SpotList } from "./SpotList";
import { SwellChart } from "./SwellChart";

const southmost = (items: SpotLive[], region: string) =>
  Math.min(...items.filter((i) => i.spot.region === region).map((i) => i.spot.lat));

/** Liste des spots : verticale sur ordinateur (comme une table des matières), défilante sur mobile. */
function SpotNav({ items, activeId }: { items: SpotLive[]; activeId: string }) {
  const regions = [...new Set(items.map((i) => i.spot.region))].sort((a, b) => southmost(items, a) - southmost(items, b));
  return (
    <nav aria-label="Spots">
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden">
        {items.map(({ spot, risk }) => {
          const active = spot._id === activeId;
          return (
            <li key={spot._id} className="shrink-0">
              <Link
                href={`/spots/${spot._id}`}
                aria-current={active ? "page" : undefined}
                className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-sm whitespace-nowrap transition-colors ${
                  active ? "border-ink bg-ink text-canvas" : "border-line-strong text-ink hover:border-ink/45"
                }`}
              >
                <FlagMark level={risk.level} size={12} />
                {spot.name}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="hidden flex-col gap-5 lg:flex">
        {regions.map((region) => (
          <div key={region}>
            <p className="mb-1.5 px-3 text-xs text-ink-muted">{region}</p>
            <ul className="flex flex-col gap-0.5">
              {items
                .filter((i) => i.spot.region === region)
                .map(({ spot, risk }) => {
                  const active = spot._id === activeId;
                  return (
                    <li key={spot._id}>
                      <Link
                        href={`/spots/${spot._id}`}
                        aria-current={active ? "page" : undefined}
                        className={`flex h-9 items-center gap-2.5 rounded-lg border px-3 text-sm transition-colors ${
                          active
                            ? "border-line-strong bg-card text-ink shadow-[var(--shadow-xs)]"
                            : "border-transparent text-ink-muted hover:bg-sunken hover:text-ink"
                        }`}
                      >
                        <span className="text-ink">
                          <FlagMark level={risk.level} size={12} />
                        </span>
                        <span className="truncate">{spot.name}</span>
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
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
    name: "Signalements ExpoSurf",
    href: "/carte",
    data: "Pollutions vues par les surfeurs",
    resolution: "Spot",
    update: "En continu, pris en compte 48 h",
  },
];

export function SpotDashboard({ live, all, intro }: { live: SpotLive; all: SpotLive[]; intro?: "home" | "spot" }) {
  const { spot, conditions: c, risk } = live;
  const copy = LEVEL_COPY[risk.level];
  const alerts = safetyAlerts({ uvMax: c?.uvMax ?? null, seaTemperature: c?.seaTemperature ?? null });

  const cells: [string, string, string][] = [
    ["Houle", num(c?.waveHeight ?? null), "m"],
    ["Période", num(c?.wavePeriod ?? null, 0), "s"],
    ["Direction", c ? compass(c.waveDirection) || "–" : "–", ""],
    ["Eau", num(c?.seaTemperature ?? null), "°C"],
    [`Vent ${c ? compass(c.windDirection) : ""}`.trim(), num(c?.windSpeed ?? null, 0), "km/h"],
    ["Pluie 72 h", num(c?.rain72h ?? null), "mm"],
    ["UV max", num(c?.uvMax ?? null), ""],
    ["Air", num(c?.airTemperature ?? null, 0), "°C"],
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
              Démarrer une session ici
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
        <div className="flex items-start gap-3 rounded-lg border border-line bg-sunken/70 p-4">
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
          <p className="mt-2 text-xs text-ink-muted">
            Webcam : {spot.webcam.label}, sur{" "}
            <a href={spot.webcam.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-ink">
              {spot.webcam.source}
            </a>
            .
          </p>
        )}

        <dl className="panel mt-4 grid grid-cols-2 gap-px overflow-hidden bg-line sm:grid-cols-4 xl:grid-cols-8">
          {cells.map(([label, value, unit]) => (
            <div key={label} className="bg-card px-4 py-3.5">
              <dt className="text-xs text-ink-muted">{label}</dt>
              <dd className="mt-1 text-xl font-medium tracking-[-0.01em] tabular">
                {value}
                {unit && value !== "–" && <span className="ml-1 font-mono text-xs font-normal text-ink-muted">{unit}</span>}
              </dd>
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
        <div className="panel px-3 pt-4 pb-2 md:px-5">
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
        <div className="panel grid overflow-hidden md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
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

      <DocSection id="sources" title="Sources de données" description="ExpoSurf croise des prévisions ouvertes, un classement officiel et les observations des surfeurs.">
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="bg-sunken/60 text-xs text-ink-muted">
              <tr className="border-b border-line">
                <th scope="col" className="px-5 py-3 font-medium">Source</th>
                <th scope="col" className="px-4 py-3 font-medium">Données</th>
                <th scope="col" className="px-4 py-3 font-medium">Résolution</th>
                <th scope="col" className="px-5 py-3 font-medium">Mise à jour</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {SOURCES.map((s) => (
                <tr key={s.name}>
                  <th scope="row" className="px-5 py-3.5 font-medium">
                    {s.href.startsWith("http") ? (
                      <a
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary-ink underline-offset-4 hover:underline"
                      >
                        {s.name}
                        <ArrowUpRight aria-hidden="true" className="size-3.5" />
                        <span className="sr-only">(nouvel onglet)</span>
                      </a>
                    ) : (
                      <Link href={s.href} className="text-primary-ink underline-offset-4 hover:underline">
                        {s.name}
                      </Link>
                    )}
                  </th>
                  <td className="px-4 py-3.5 text-ink-muted">{s.data}</td>
                  <td className="px-4 py-3.5 font-mono text-[13px] whitespace-nowrap">{s.resolution}</td>
                  <td className="px-5 py-3.5 whitespace-nowrap">{s.update}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>
    </DocsLayout>
  );
}
