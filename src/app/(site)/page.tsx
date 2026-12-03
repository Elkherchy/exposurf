import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { collections, getSpotsLive, requestTime } from "@/lib/data";
import { Banner, PageShell, Skeleton } from "@/components/PageShell";
import { SpotDashboard } from "@/components/SpotDashboard";

const DEFAULT_SPOT = "biarritz-cote-des-basques";

export default function HomePage() {
  return (
    <>
      <Banner title="Conditions et qualité de l’eau" subtitle="Houle, pluie et pollution, spot par spot, mises à jour toutes les heures" />
      <PageShell>
        <Suspense fallback={<DashboardSkeleton />}>
          <Home />
        </Suspense>
      </PageShell>
    </>
  );
}

async function Home() {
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
  if (!featured) return <p className="panel p-6">Aucun spot en base. Lancez « npm run seed ».</p>;

  return <SpotDashboard live={featured} all={live} intro="home" />;
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
      <Skeleton className="hidden h-[28rem] lg:block" />
      <div className="flex flex-col gap-6">
        <Skeleton className="h-40" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}
