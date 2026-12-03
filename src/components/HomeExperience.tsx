import type { ReactNode } from "react";
import Link from "next/link";
import { Activity, CloudRain, Database, Droplets, MapPin, ShieldCheck, Timer, Waves, Wind } from "lucide-react";
import type { SpotLive } from "@/lib/data";
import { hourOf, num } from "@/lib/format";
import { LEVEL_COPY } from "@/lib/risk";
import { FlagMark } from "./Flag";
import { Reveal } from "./Motion";
import { SwellPreview } from "./SwellPreview";

export function HomeHero({ children }: { children: ReactNode }) {
  return (
    <section className="ocean-hero" aria-labelledby="home-title">
      <div className="ocean-hero-photo" aria-hidden="true" />
      <div className="ocean-hero-grid" aria-hidden="true" />
      <div className="ocean-container ocean-hero-inner">
        <div className="ocean-hero-copy">
          <Reveal className="ocean-eyebrow"><Waves size={16} aria-hidden="true" /> POUR CEUX QUI VIVENT L’OCÉAN</Reveal>
          <h1 id="home-title" className="ocean-hero-title">
            <span>La bonne vague.</span>
            <span>La bonne eau.</span>
            <span className="ocean-accent">Le bon moment.</span>
          </h1>
          <Reveal base={180} as="p" className="ocean-hero-description">
            L’océan vous appelle. Avant de plonger, découvrez les conditions et la qualité de l’eau de votre spot.
          </Reveal>
          <Reveal base={260} className="ocean-hero-actions">
            <a href="#explorer" className="ocean-button ocean-button-primary"><MapPin size={18} aria-hidden="true" /> Trouver mon spot</a>
            <Link href="/carte" className="ocean-button ocean-button-glass">Explorer la carte</Link>
          </Reveal>
          <Reveal base={320} className="ocean-hero-note"><ShieldCheck size={16} aria-hidden="true" /> Des données ouvertes. Un océan en commun.</Reveal>
        </div>
        <div className="ocean-hero-preview">{children}</div>
        <div className="ocean-hero-bottom">
          <span>PRENDRE LA VAGUE. PRENDRE SOIN DE L’OCÉAN.</span>
          <span className="ocean-scroll-mark" aria-hidden="true"><span /> Explorer plus bas</span>
        </div>
      </div>
    </section>
  );
}

export function FeaturedSpot({ live }: { live: SpotLive }) {
  const { spot, conditions: c, risk } = live;
  return (
    <article className="ocean-live-card">
      <div className="ocean-live-topline"><span><span className="ocean-live-dot" /> VOTRE PROCHAINE SESSION</span><Waves size={19} aria-hidden="true" /></div>
      <p className="ocean-live-location"><MapPin size={14} aria-hidden="true" /> {spot.city} · {spot.region}</p>
      <h2>{spot.name}</h2>
      <div className={`ocean-risk-badge ocean-risk-${risk.level}`}><FlagMark level={risk.level} size={14} />{LEVEL_COPY[risk.level].title}</div>
      <div className="ocean-featured-swell"><SwellPreview className="ocean-live-wave" values={c?.swell.map((point) => point.value) ?? []} /><p>HOULE PRÉVISIONNELLE · 24 H</p></div>
      <dl className="ocean-live-metrics">
        <div><dt><Waves size={15} aria-hidden="true" /> Houle</dt><dd>{num(c?.waveHeight ?? null)}<span> m</span></dd></div>
        <div><dt><Droplets size={15} aria-hidden="true" /> Eau</dt><dd>{num(c?.seaTemperature ?? null)}<span> °C</span></dd></div>
        <div><dt><Wind size={15} aria-hidden="true" /> Vent</dt><dd>{num(c?.windSpeed ?? null, 0)}<span> km/h</span></dd></div>
      </dl>
      <Link href={`/spots/${spot._id}`} className="ocean-button ocean-button-white">Voir les conditions du spot</Link>
      <p className="ocean-live-updated">{c ? `Prévisions de ${hourOf(c.hour)} · actualisées chaque heure` : "Prévisions météo momentanément indisponibles"}</p>
    </article>
  );
}

export function FeaturedSkeleton() {
  return <div className="ocean-live-card ocean-live-loading" aria-label="Chargement des conditions"><Waves size={32} aria-hidden="true" /><p>À l’écoute de l’océan…</p><div className="h-7 w-52 animate-pulse rounded bg-white/10" /><div className="mt-4 h-20 w-full animate-pulse rounded bg-white/5" /></div>;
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
      <section className="ocean-container ocean-mission-wrap" aria-labelledby="mission-title">
        <div className="ocean-mission">
          <div className="ocean-mission-rings" aria-hidden="true"><Waves strokeWidth={1} /></div>
          <div><p className="ocean-eyebrow">UN OCÉAN. UNE COMMUNAUTÉ.</p><h2 id="mission-title">La prochaine vague<br />commence avec vous.</h2><p>Un pseudo, votre planche et l’envie de faire la différence.<br />Rejoignez l’aventure ExpoSurf.</p><Link href="/bienvenue" className="ocean-button ocean-button-white">Créer mon profil <Waves size={18} aria-hidden="true" /></Link></div>
          <span className="ocean-mission-caption"><CloudRain size={15} aria-hidden="true" /> Observer aujourd’hui. Préserver demain.</span>
        </div>
      </section>
    </>
  );
}
