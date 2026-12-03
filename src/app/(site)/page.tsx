import { cache, Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { collections, getSpotsLive, requestTime } from "@/lib/data";
import { Skeleton } from "@/components/PageShell";
import { FeaturedSkeleton, FeaturedSpot, HomeHero, OceanMission } from "@/components/HomeExperience";
import { OceanStory } from "@/components/OceanStory";
import { SpotExplorer } from "@/components/SpotExplorer";

const DEFAULT_SPOT = "biarritz-cote-des-basques";

export default function HomePage() {
  return (
    <main id="main-content">
      <HomeHero><Suspense fallback={<FeaturedSkeleton />}><HomeFeatured /></Suspense></HomeHero>
      <OceanStory />
      <Suspense fallback={<DashboardSkeleton />}><HomeSpots /></Suspense>
      <OceanMission />
    </main>
  );
}

const homeData = cache(async () => {
  const user = await getCurrentUser();
  const now = await requestTime();
  const [live, last] = await Promise.all([
    getSpotsLive(now),
    user
      ? collections().then(({ sessions }) => sessions.findOne({ userId: user._id }, { sort: { startedAt: -1 } }))
      : null,
  ]);

  // Spot mis en avant : celui de la dernière session, sinon la Côte des Basques.
  const featured = live.find((l) => l.spot._id === (last?.spotId ?? DEFAULT_SPOT)) ?? live[0];
  return { featured, live };
});

async function HomeFeatured() {
  const { featured } = await homeData();
  if (!featured) return <div className="ocean-live-card"><h2>L’océan vous attend.</h2><p>Les spots seront bientôt disponibles.</p></div>;
  return <FeaturedSpot live={featured} />;
}

async function HomeSpots() {
  const { live } = await homeData();
  return <SpotExplorer spots={live.map(({ spot, conditions: c, risk }) => ({ id: spot._id, name: spot.name, city: spot.city, region: spot.region, lat: spot.lat, lon: spot.lon, level: risk.level, wave: c?.waveHeight ?? null, water: c?.seaTemperature ?? null, wind: c?.windSpeed ?? null, swell: c?.swell.map((point) => point.value) ?? [] }))} />;
}

function DashboardSkeleton() {
  return (
    <div className="ocean-container py-20" aria-label="Chargement des spots">
      <Skeleton className="mb-8 h-14 max-w-lg" />
      <div className="grid gap-5 md:grid-cols-3">{[0, 1, 2].map((id) => <Skeleton key={id} className="h-80" />)}</div>
    </div>
  );
}
