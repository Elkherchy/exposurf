import type { ReactNode } from "react";
import Link from "next/link";
import { Activity, Check, Database, Droplets, MapPin, ShieldCheck, Timer, Waves } from "lucide-react";
import type { SpotLive } from "@/lib/data";
import { hourOf, num } from "@/lib/format";
import { LEVEL_COPY } from "@/lib/risk";
import { FlagMark } from "./Flag";
import { AnimatedHero, DeviceFrame, SurfMark } from "./AnimatedHero";
import { SwellPreview } from "./SwellPreview";
import { OceanClosing } from "./OceanClosing";

export function HomeHero({ children }: { children: ReactNode }) {
  return <AnimatedHero>{children}</AnimatedHero>;
}

export function FeaturedSpot({ live }: { live: SpotLive }) {
  const { spot, conditions: c, risk } = live;
  return (
    <article className="replica-device-assembly" aria-label={`Votre prochain spot : ${spot.name}`}>
      <DeviceFrame />
      <Link href={`/spots/${spot._id}`} className="replica-screen replica-view-0" aria-label={`Consulter les conditions à ${spot.name}`}>
        <span className="replica-island" aria-hidden="true" />
        <div className="replica-app-header"><span>Votre prochain spot</span><Waves size={19} aria-hidden="true" /><strong>Écume</strong></div>
        <div className="replica-app-body">
          <div className="replica-app-tabs"><span>Conditions</span><span>24 heures</span></div>
          <p className="replica-app-location"><MapPin size={10} aria-hidden="true" />{spot.city}</p>
          <h2>{spot.name}</h2>
          <div className={`ocean-risk-badge ocean-risk-${risk.level}`}><FlagMark level={risk.level} size={11} />{LEVEL_COPY[risk.level].title}</div>
          <dl className="replica-app-stats"><div><dt>Houle</dt><dd>{num(c?.waveHeight ?? null)}<small> m</small></dd></div><div><dt>Eau</dt><dd>{num(c?.seaTemperature ?? null)}<small> °C</small></dd></div></dl>
          <p className="replica-app-chart-label">HOULE DES 24 PROCHAINES HEURES</p>
          <div className="replica-app-chart"><SwellPreview values={c?.swell.map((point) => point.value) ?? []} /></div>
          <div className="replica-app-risk"><ShieldCheck size={20} aria-hidden="true" /><span>Indice de risque<strong>{risk.score} / 100</strong></span></div>
          <p className="replica-app-time">{c ? `Prévisions de ${hourOf(c.hour)}` : "Prévisions indisponibles"}</p>
          <span className="replica-app-cta">Voir mon spot</span>
        </div>
        <div className="replica-app-nav" aria-hidden="true"><span><Waves />Spots</span><span><MapPin />Carte</span><span><Timer />Session</span></div>
        <span className="replica-screen-glare" aria-hidden="true" />
      </Link>
      <Link href={`/session?spot=${spot._id}`} className="replica-screen replica-view-1" aria-label={`Préparer une session à ${spot.name}`}>
        <span className="replica-island" aria-hidden="true" />
        <div className="replica-app-header"><span>Votre prochaine session</span><Timer size={19} aria-hidden="true" /><strong>Écume</strong></div>
        <div className="replica-app-body replica-session-screen"><div className="replica-app-tabs"><span>Ma session</span><span>Mon suivi</span></div><p className="replica-app-location"><MapPin size={10} aria-hidden="true" />{spot.city}</p><h2>{spot.name}</h2><div className="replica-phone-timer"><Timer size={24} aria-hidden="true" /><strong>00:00</strong><span>Prêt à prendre la vague ?</span></div><div className="replica-phone-detail"><Waves size={16} aria-hidden="true" /><span>Profitez de votre session<small>Le chrono s’occupe du reste.</small></span></div><div className="replica-phone-detail"><ShieldCheck size={16} aria-hidden="true" /><span>Vos données, votre choix<small>Un profil pseudonyme suffit.</small></span></div><span className="replica-app-cta">Préparer ma session</span><p className="replica-app-time">Votre session commence quand vous le décidez.</p></div><span className="replica-screen-glare" aria-hidden="true" />
      </Link>
      <Link href={`/signaler?spot=${spot._id}`} className="replica-screen replica-view-2" aria-label={`Signaler une observation à ${spot.name}`}>
        <span className="replica-island" aria-hidden="true" />
        <div className="replica-app-header"><span>Observer pour protéger</span><ShieldCheck size={19} aria-hidden="true" /><strong>Écume</strong></div>
        <div className="replica-app-body replica-protect-screen"><div className="replica-app-tabs"><span>Mon observation</span><span>Mon impact</span></div><p className="replica-app-location"><MapPin size={10} aria-hidden="true" />{spot.city}</p><h2>L’océan a besoin de vous.</h2><p className="replica-phone-description">Vous voyez quelque chose sur votre spot ? Chaque observation compte.</p><div className="replica-phone-detail"><MapPin size={16} aria-hidden="true" /><span>{spot.name}<small>Votre spot d’observation</small></span></div><div className="replica-phone-categories"><span>Déchets</span><span>Mousse suspecte</span><span>Rejet en mer</span><span>Eau trouble</span></div><div className="replica-phone-detail"><ShieldCheck size={19} aria-hidden="true" /><span>Une communauté qui veille<small>Partagez ce que vous observez.</small></span></div><span className="replica-app-cta">Faire un signalement</span><p className="replica-app-time">Observer aujourd’hui. Préserver demain.</p></div><span className="replica-screen-glare" aria-hidden="true" />
      </Link>
      <div className="replica-notification"><span><Check size={18} aria-hidden="true" /></span><div><b>Les conditions de votre spot</b><small>{LEVEL_COPY[risk.level].title} · {spot.city}</small></div></div>
      <div className="replica-brand-tile" data-hero-traveller-source><SurfMark /></div>
      <div className="replica-spaces-card" aria-hidden="true"><div><b>Votre océan</b><span>Trois réflexes</span></div><p className="replica-space-0"><i />Observer <small>Conditions</small></p><p className="replica-space-1"><i />Surfer <small>Sessions</small></p><p className="replica-space-2"><i />Protéger <small>Ensemble</small><Check size={12} /></p></div>
    </article>
  );
}

export function FeaturedSkeleton() {
  return <div className="replica-device-assembly replica-loading-device" aria-label="Chargement des conditions"><DeviceFrame /><div className="replica-screen"><div className="replica-app-header"><Waves size={24} aria-hidden="true" /><strong>Écume</strong></div><div className="replica-app-body"><p>À l’écoute de l’océan…</p><div className="mt-6 h-28 animate-pulse rounded-xl bg-slate-100" /><div className="mt-5 h-12 animate-pulse rounded-xl bg-slate-100" /></div></div><div className="replica-brand-tile" data-hero-traveller-source><SurfMark /></div></div>;
}

export function DataRibbon() {
  return (
    <div className="ocean-data-ribbon">
      <div className="ocean-container">
        <p>LA SCIENCE AU SERVICE<br /><strong>DE VOS SESSIONS.</strong></p>
        <span><Waves aria-hidden="true" /> Open-Meteo <small>Prévisions marines</small></span>
        <span><Database aria-hidden="true" /> data.gouv.fr <small>Qualité des eaux</small></span>
        <span><Activity aria-hidden="true" /> Communauté <small>Observations sur le terrain</small></span>
      </div>
    </div>
  );
}

const STEPS = [
  { Icon: ShieldCheck, title: "Avant l’eau, les bonnes infos.", copy: "Houle, vent, pluie et qualité de l’eau : comprenez votre spot avant de vous lancer.", label: "Consulter les conditions", href: "#explorer" },
  { Icon: Timer, title: "Votre session compte.", copy: "Lancez le chrono, profitez des vagues. Au retour, partagez vos observations en 30 secondes.", label: "Démarrer une session", href: "/session" },
  { Icon: Droplets, title: "Ensemble, veillons sur l’océan.", copy: "Vos observations aident Surfrider à mieux connaître l’exposition des surfeurs, toute l’année.", label: "Signaler une pollution", href: "/signaler" },
];

export function OceanMission() {
  return (
    <>
      <section className="ocean-container ocean-journey" aria-labelledby="journey-title">
        <div className="ocean-section-heading"><div><p className="ocean-kicker">PLUS QU’UNE PRÉVISION</p><h2 id="journey-title">À chaque session,<br /><span className="text-ink-muted">un peu plus d’impact.</span></h2></div><p>Profiter de l’océan et le protéger.<br />Deux réflexes qui vont ensemble.</p></div>
        <div className="ocean-step-grid">{STEPS.map(({ Icon, title, copy, href, label }) => <article key={title} className="ocean-step"><span className="ocean-step-icon"><Icon size={23} aria-hidden="true" /></span><h3>{title}</h3><p>{copy}</p><Link href={href}>{label}</Link></article>)}</div>
      </section>
      <OceanClosing />
    </>
  );
}
