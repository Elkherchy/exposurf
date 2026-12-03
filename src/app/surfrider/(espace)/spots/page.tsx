import { Suspense } from "react";
import type { Metadata } from "next";
import { DemoToggle } from "../../_components/DashActions";
import { includeDemoPref, requireStaff } from "@/lib/auth";
import { getDashboard, requestTime } from "@/lib/data";
import { SpotTable } from "../../_components/SpotTable";
import { Card, DemoNotice, PageSkeleton, PageTitle, PanelTitle } from "../../_components/ui";

export const metadata: Metadata = { title: "Spots — Espace Surfrider" };

export default function SpotsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  await requireStaff("/surfrider/spots");
  const includeDemo = await includeDemoPref();
  const d = await getDashboard(await requestTime(), includeDemo);

  return (
    <>
      <PageTitle
        title="Spots"
        subtitle="Surfrider Foundation"
        description="Chaque spot suivi, son classement officiel et ce que les sessions des surfeurs en disent."
        actions={
          <DemoToggle includeDemo={includeDemo} />
        }
      />
      <DemoNotice demo={d.totals.demoSessions} total={d.totals.sessions} includeDemo={includeDemo} />
      <Card className="p-5 md:p-6">
        <PanelTitle title="Sessions par spot" description="Recherchez ou filtrez les spots suivis. La flèche ouvre leurs sessions." />
        <SpotTable
          rows={d.spots.map((s) => ({
            id: s.spot._id,
            name: s.spot.name,
            city: s.spot.city,
            quality: s.spot.qsb.quality,
            sessions: s.sessions,
            hours: s.hours,
            offSeasonShare: s.offSeasonShare,
            meanRisk: s.meanRisk,
            followedUp: s.followedUp,
            withSymptoms: s.withSymptoms,
            reports: s.reports,
          }))}
        />
      </Card>
    </>
  );
}
