import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getSpotsLive, requestTime } from "@/lib/data";
import { Banner, PageShell, Skeleton } from "@/components/PageShell";
import { SpotDashboard } from "@/components/SpotDashboard";
import { ShareLinks } from "@/components/ShareLinks";

export default function SpotPage({ params }: PageProps<"/spots/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <div className="h-48 bg-stage md:h-56" />
          <PageShell>
            <Skeleton className="h-[30rem]" />
          </PageShell>
        </>
      }
    >
      <SpotDetail params={params} />
    </Suspense>
  );
}

async function SpotDetail({ params }: { params: PageProps<"/spots/[id]">["params"] }) {
  const { id } = await params;
  const live = await getSpotsLive(await requestTime());
  const current = live.find((l) => l.spot._id === id);
  if (!current) notFound();

  return (
    <>
      <Banner title={current.spot.name} subtitle={`Conditions et qualité de l’eau à ${current.spot.city}, ${current.spot.region}`} />
      <PageShell>
        <SpotDashboard live={current} all={live} intro="spot" />
        <section aria-labelledby="share-title" className="mt-12 border-t border-line pt-8">
          <h2 id="share-title" className="mb-3 text-sm font-medium text-ink">
            Prévenir les copains avant d’aller à l’eau
          </h2>
          <ShareLinks path={`/spots/${current.spot._id}`} text={`Qualité de l’eau à ${current.spot.name} (${current.spot.city}), sur ExpoSurf`} />
        </section>
      </PageShell>
    </>
  );
}
