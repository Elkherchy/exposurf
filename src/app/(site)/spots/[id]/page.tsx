import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getSpot, getSpotsLive, requestTime } from "@/lib/data";
import { Banner, PageShell, Skeleton } from "@/components/PageShell";
import { SpotDashboard } from "@/components/SpotDashboard";
import { ShareLinks } from "@/components/ShareLinks";
import { Guardians } from "@/components/Guardians";
import { getCurrentUserId } from "@/lib/auth";
import { ContentCard } from "@/components/InteriorContent";

export default function SpotPage({ params }: PageProps<"/spots/[id]">) {
  return (
    <Suspense
      fallback={
        <PageShell>
          <Skeleton className="interior-hero-skeleton" />
          <Skeleton className="h-[30rem]" />
        </PageShell>
      }
    >
      <SpotDetail params={params} />
    </Suspense>
  );
}

async function SpotDetail({ params }: { params: PageProps<"/spots/[id]">["params"] }) {
  const { id } = await params;
  const [spot, viewerId] = await Promise.all([getSpot(id), getCurrentUserId()]);
  if (!spot) notFound();

  return (
    <PageShell>
      <Banner title={spot.name} subtitle={`Conditions et qualité de l’eau à ${spot.city}, ${spot.region}`} />
      <Suspense fallback={<Skeleton className="h-[30rem]" />}>
        <SpotConditions id={id}>
          <Guardians spotId={id} name={spot.name} viewerId={viewerId ?? undefined} />
          <ContentCard id="share" title="Prévenir les copains avant d’aller à l’eau">
            <ShareLinks path={`/spots/${spot._id}`} text={`Qualité de l’eau à ${spot.name} (${spot.city}), sur Écume`} />
          </ContentCard>
        </SpotConditions>
      </Suspense>
    </PageShell>
  );
}

async function SpotConditions({ id, children }: { id: string; children: React.ReactNode }) {
  const live = await getSpotsLive(await requestTime());
  const current = live.find((item) => item.spot._id === id);
  if (!current) notFound();
  return <SpotDashboard live={current} all={live} intro="spot">{children}</SpotDashboard>;
}
