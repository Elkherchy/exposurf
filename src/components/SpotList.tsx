import Link from "next/link";
import { Droplets, MapPin, Waves } from "lucide-react";
import type { SpotLive } from "@/lib/data";
import { num } from "@/lib/format";
import { LEVEL_COPY } from "@/lib/risk";
import { FlagMark } from "./Flag";

/** Les mêmes cartes de comparaison sur ordinateur et sur mobile. */
export function SpotList({ items }: { items: SpotLive[] }) {
  const southmost = (region: string) => Math.min(...items.filter((item) => item.spot.region === region).map((item) => item.spot.lat));
  const regions = [...new Set(items.map((item) => item.spot.region))].sort((a, b) => southmost(a) - southmost(b));
  return (
    <div className="spot-comparisons">
      {regions.map((region) => {
        const spots = items.filter((item) => item.spot.region === region);
        return <section key={region} aria-label={region}>
          <h3 className="spot-region-title">{region}<span>{spots.length} spot{spots.length > 1 ? "s" : ""}</span></h3>
          <ul className="spot-comparison-grid">
            {spots.map(({ spot, conditions, risk }) => (
              <li key={spot._id}>
                <Link href={`/spots/${spot._id}`} className="spot-comparison-card">
                  <span className="spot-comparison-status"><FlagMark level={risk.level} size={15} />{LEVEL_COPY[risk.level].title}</span>
                  <span className="spot-comparison-name">{spot.name}</span>
                  <span className="spot-comparison-city"><MapPin aria-hidden="true" />{spot.city}</span>
                  <span className="spot-comparison-values">
                    <span><span><Waves aria-hidden="true" />Houle</span><strong>{conditions?.waveHeight != null ? `${num(conditions.waveHeight)} m` : "—"}</strong></span>
                    <span><span><Droplets aria-hidden="true" />Eau</span><strong>{conditions?.seaTemperature != null ? `${num(conditions.seaTemperature)} °C` : "—"}</strong></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>;
      })}
    </div>
  );
}
