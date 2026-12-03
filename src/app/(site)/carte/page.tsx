import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Megaphone } from "lucide-react";
import { getRecentReports, getSpotsLive, requestTime } from "@/lib/data";
import { POLLUTIONS, labelOf } from "@/lib/domain";
import { shortDay } from "@/lib/format";
import { LEVEL_COPY } from "@/lib/risk";
import { FlagMark } from "@/components/Flag";
import { PageHeader, PageShell, Skeleton, secondaryButton } from "@/components/PageShell";
import { ContentCard } from "@/components/InteriorContent";
import { MapView, type MapSpot } from "./MapView";

export const metadata: Metadata = { title: "Carte" };

export default function MapPage() {
  return (
    <PageShell>
      <PageHeader
        eyebrow="Explorer le littoral"
        title="Carte des spots"
        lead="Le niveau de risque de chaque spot et les pollutions signalées par les surfeurs cette semaine. Zoomez pour voir la houle."
        actions={
          <Link href="/signaler" className={secondaryButton}>
            <Megaphone aria-hidden="true" className="size-4" />
            Signaler une pollution
          </Link>
        }
      />
      <Suspense fallback={<Skeleton className="h-[60dvh]" />}>
        <MapContent />
      </Suspense>
    </PageShell>
  );
}

async function MapContent() {
  const now = await requestTime();
  const [live, reports] = await Promise.all([getSpotsLive(now), getRecentReports(now, 7)]);
  const realReports = reports.filter((r) => !r.demo);
  const spotName = new Map(live.map((l) => [l.spot._id, l.spot.name]));
  // GreenSkill : un seul passage sur les signalements (avant : un filtre complet par spot).
  const reportsBySpot = Map.groupBy(realReports, (r) => r.spotId);

  const spots: MapSpot[] = live.map(({ spot, conditions, risk }) => ({
    id: spot._id,
    name: spot.name,
    city: spot.city,
    lat: spot.lat,
    lon: spot.lon,
    level: risk.level,
    levelTitle: LEVEL_COPY[risk.level].title,
    waveHeight: conditions?.waveHeight ?? null,
    reports: reportsBySpot.get(spot._id)?.length ?? 0,
  }));

  return (
    <div className="interior-content-stack">
      <ContentCard id="spot-map" title="Les spots sur la carte">
        <div className="panel overflow-hidden p-1.5">
          <MapView spots={spots} />
        </div>
        <ul aria-label="Légende" className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-muted">
          {(["low", "moderate", "high"] as const).map((level) => (
            <li key={level} className="flex items-center gap-2">
              <span className="text-ink">
                <FlagMark level={level} size={14} />
              </span>
              {LEVEL_COPY[level].flag}, {LEVEL_COPY[level].title.toLowerCase()}
            </li>
          ))}
        </ul>
      </ContentCard>

      <ContentCard id="reports" title="Signalements" description="Les 7 derniers jours, du plus récent au plus ancien.">
        {realReports.length === 0 ? (
          <div className="panel p-6">
            <p className="font-medium">Aucun signalement cette semaine</p>
            <p className="mt-1 text-sm text-ink-muted">Bonne nouvelle, ou personne n’a encore signalé. Vous voyez quelque chose ?</p>
            <Link href="/signaler" className={`${secondaryButton} mt-5`}>
              Signaler une pollution
            </Link>
          </div>
        ) : (
          <ul className="panel divide-y divide-line overflow-hidden">
            {realReports.slice(0, 20).map((r) => (
              <li key={r._id} className="px-5 py-4">
                <p className="text-sm font-medium">{r.types.map((t) => labelOf(POLLUTIONS, t)).join(", ")}</p>
                <p className="mt-0.5 text-sm text-ink-muted">
                  {spotName.get(r.spotId)}, <span className="font-mono text-xs">{shortDay(r.createdAt)}</span>
                </p>
                {r.comment && <p className="mt-2 text-sm text-ink">« {r.comment} »</p>}
              </li>
            ))}
          </ul>
        )}
      </ContentCard>
    </div>
  );
}
