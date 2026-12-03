"use client";

import { useState } from "react";
import Link from "next/link";
import { Droplets, MapIcon, MapPin, Search, Waves, Wind, X } from "lucide-react";
import type { RiskLevelId } from "@/lib/domain";
import { LEVEL_COPY } from "@/lib/risk";
import { num } from "@/lib/format";
import { FlagMark } from "./Flag";
import { SwellPreview } from "./SwellPreview";
import { useLiveData } from "@/lib/use-live-data";

export interface ExplorerSpot {
  id: string;
  name: string;
  city: string;
  region: string;
  lat: number;
  lon: number;
  level: RiskLevelId;
  wave: number | null;
  water: number | null;
  wind: number | null;
  swell: (number | null)[];
}

const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

type ApiSpot = Pick<ExplorerSpot, "id" | "name" | "city" | "region" | "lat" | "lon"> & { risk: { level: RiskLevelId }; conditions: { waveHeight: number | null; seaTemperature: number | null; windSpeed: number | null; swell: { value: number | null }[] } | null };

export function SpotExplorer({ spots: initialSpots }: { spots: ExplorerSpot[] }) {
  const { data, error } = useLiveData<ApiSpot[]>("/api/spots");
  const spots = data ? data.map((s) => ({ ...s, level: s.risk.level, wave: s.conditions?.waveHeight ?? null, water: s.conditions?.seaTemperature ?? null, wind: s.conditions?.windSpeed ?? null, swell: s.conditions?.swell.map((p) => p.value) ?? [] })) : initialSpots;
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState("Tous les spots");
  const [expanded, setExpanded] = useState(false);
  const regions = ["Tous les spots", ...new Set(spots.map((s) => s.region))];
  const filtered = spots.filter((s) => (region === "Tous les spots" || s.region === region) && normalize(`${s.name} ${s.city} ${s.region}`).includes(normalize(query.trim())));
  const visible = expanded || query || region !== "Tous les spots" ? filtered : filtered.slice(0, 6);

  return (
    <section className="ocean-container ocean-explorer" id="explorer" aria-labelledby="explorer-title">
      <div className="ocean-section-heading"><div><p className="ocean-kicker">VOTRE TERRAIN DE JEU</p><h2 id="explorer-title">Où allez-vous à l’eau ?</h2><p>Du Pays basque à la Manche, trouvez votre prochaine session.</p></div><Link href="/carte" className="ocean-map-link"><MapIcon size={17} aria-hidden="true" /> Vue carte</Link></div>
      <div className="ocean-explorer-toolbar">
        <div className="ocean-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Rechercher un spot, une ville ou un département" placeholder="Un spot, une ville…" value={query} onChange={(event) => setQuery(event.target.value)} />{query && <button type="button" onClick={() => setQuery("")} aria-label="Effacer la recherche"><X size={16} aria-hidden="true" /></button>}</div>
        <p className="ocean-result-count" role="status">{filtered.length} spot{filtered.length !== 1 ? "s" : ""} suivi{filtered.length !== 1 ? "s" : ""}</p>
      </div>
      <div className="ocean-region-filters" role="group" aria-label="Filtrer par département">{regions.map((name) => <button type="button" key={name} aria-pressed={region === name} onClick={() => { setRegion(name); setExpanded(false); }}>{name}</button>)}</div>
      {visible.length ? <div className="ocean-spot-grid">{visible.map((spot) => <Link className="ocean-spot-card" href={`/spots/${spot.id}`} key={spot.id} aria-label={`Voir ${spot.name}, ${spot.city} : ${LEVEL_COPY[spot.level].title}`}>
        <div className="ocean-spot-top"><span className={`ocean-risk-badge ocean-risk-${spot.level}`}><FlagMark level={spot.level} size={12} />{LEVEL_COPY[spot.level].title}</span><span className="ocean-spot-coordinate">{Math.abs(spot.lat).toFixed(2)}° N · {Math.abs(spot.lon).toFixed(2)}° {spot.lon < 0 ? "O" : "E"}</span></div>
        <h3>{spot.name}</h3><p className="ocean-spot-city"><MapPin size={13} aria-hidden="true" />{spot.city}<span>· {spot.region}</span></p>
        <div className="ocean-sparkline"><SwellPreview values={spot.swell} /><span>HOULE · 24 H</span></div>
        <dl className="ocean-spot-metrics"><div><dt><Waves size={14} aria-hidden="true" /> Houle</dt><dd>{num(spot.wave)} <span>m</span></dd></div><div><dt><Droplets size={14} aria-hidden="true" /> Eau</dt><dd>{num(spot.water)} <span>°C</span></dd></div><div><dt><Wind size={14} aria-hidden="true" /> Vent</dt><dd>{num(spot.wind, 0)} <span>km/h</span></dd></div></dl>
        <span className="ocean-spot-link">Explorer ce spot <span className="ocean-spot-link-icon"><Waves size={16} aria-hidden="true" /></span></span>
      </Link>)}</div> : <div className="ocean-empty"><Search size={28} aria-hidden="true" /><h3>Aucun spot trouvé</h3><p>Essayez une autre ville ou un autre département.</p><button type="button" className="ocean-button ocean-button-primary" onClick={() => { setQuery(""); setRegion("Tous les spots"); }}>Afficher tous les spots</button></div>}
      {!expanded && !query && region === "Tous les spots" && filtered.length > 6 && <div className="ocean-explorer-more"><button className="ocean-button ocean-button-outline" type="button" onClick={() => setExpanded(true)}>Découvrir les {spots.length} spots</button></div>}
      <p className="ocean-indicator-note">Le niveau de risque est un indicateur. Consultez les consignes locales avant la baignade.</p>
      {error && <p role="status" className="mt-3 text-sm text-ink-muted">Les conditions ne peuvent pas être actualisées. Les dernières données disponibles restent affichées.</p>}
    </section>
  );
}
