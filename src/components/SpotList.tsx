import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { SpotLive } from "@/lib/data";
import { num } from "@/lib/format";
import { LEVEL_COPY } from "@/lib/risk";
import { FlagMark } from "./Flag";

const GRID = "grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-4 sm:grid-cols-[auto_minmax(0,1fr)_8rem_4rem_4rem_auto]";

/** Spots en panneau unique, groupés par département du sud au nord, lus comme un tableau. */
export function SpotList({ items }: { items: SpotLive[] }) {
  const southmost = (region: string) => Math.min(...items.filter((i) => i.spot.region === region).map((i) => i.spot.lat));
  const regions = [...new Set(items.map((i) => i.spot.region))].sort((a, b) => southmost(a) - southmost(b));

  return (
    <div className="panel overflow-hidden">
      <div aria-hidden="true" className={`${GRID} hidden border-b border-line px-5 py-3 text-xs text-ink-muted sm:grid`}>
        <span className="w-[18px]" />
        <span>Spot</span>
        <span>Niveau</span>
        <span className="text-right">Houle</span>
        <span className="text-right">Eau</span>
        <span className="w-4" />
      </div>
      {regions.map((region, r) => {
        const spots = items.filter((i) => i.spot.region === region);
        return (
          <section key={region} aria-label={region} className={r > 0 ? "border-t border-line" : ""}>
            <h3 className="flex items-center justify-between bg-sunken/70 px-5 py-2 text-xs font-medium text-ink-muted">
              {region}
              <span className="font-mono tabular">{spots.length}</span>
            </h3>
            <ul className="divide-y divide-line">
              {spots.map(({ spot, conditions, risk }) => (
                <li key={spot._id}>
                  <Link
                    href={`/spots/${spot._id}`}
                    className={`${GRID} group min-h-16 px-5 py-3.5 transition-colors hover:bg-sunken/70`}
                  >
                    <span className="text-ink">
                      <FlagMark level={risk.level} size={18} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink">{spot.name}</span>
                      <span className="block truncate text-sm text-ink-muted">
                        <span className="sm:hidden">{LEVEL_COPY[risk.level].title}, </span>
                        {spot.city}
                      </span>
                    </span>
                    <span className="hidden text-sm text-ink sm:block">{LEVEL_COPY[risk.level].title}</span>
                    <span className="text-right font-mono text-sm text-ink tabular">{num(conditions?.waveHeight ?? null)} m</span>
                    <span className="hidden text-right font-mono text-sm text-ink-muted tabular sm:block">
                      {conditions?.seaTemperature != null ? `${num(conditions.seaTemperature)}°` : "–"}
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-4 text-ink-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-ink"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
