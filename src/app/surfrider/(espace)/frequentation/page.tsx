import { Suspense } from "react";
import type { Metadata } from "next";
import { DemoToggle } from "../../_components/DashActions";
import { includeDemoPref, requireStaff } from "@/lib/auth";
import { getDashboard, requestTime } from "@/lib/data";
import { num, percent } from "@/lib/format";
import { Bars, Card, DemoNotice, PageSkeleton, PageTitle, PanelTitle, StatStrip } from "../../_components/ui";

export const metadata: Metadata = { title: "Fréquentation — Espace Surfrider" };

export default function CrowdPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  await requireStaff("/surfrider/frequentation");
  const includeDemo = await includeDemoPref();
  const d = await getDashboard(await requestTime(), includeDemo);
  const t = d.totals;

  return (
    <>
      <PageTitle
        title="Fréquentation"
        subtitle="Surfrider Foundation"
        description="Qui partage l’eau avec les surfeurs : baigneurs, autres pratiquants et bateaux, estimés à chaque session."
        actions={
          <DemoToggle includeDemo={includeDemo} />
        }
      />
      <DemoNotice demo={t.demoSessions} total={t.sessions} includeDemo={includeDemo} />

      <StatStrip
        items={[
          { label: "Sessions", value: num(t.sessions, 0), note: "Cumul" },
          { label: "Surfeurs", value: num(t.surfers, 0), note: "Profils ayant partagé" },
          { label: "Heures dans l’eau", value: num(t.hours, 0), note: "Cumul" },
          { label: "Durée moyenne", value: t.sessions ? `${Math.round((t.hours * 60) / t.sessions)} min` : "–", note: "Par session" },
        ]}
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-5 md:p-6">
          <PanelTitle title="Affluence autour des surfeurs" description="Part des sessions avec 6 personnes ou bateaux ou plus." />
          <Bars
            items={d.crowd.map((c) => ({ id: c.id, label: c.label, value: t.sessions ? c.busy / t.sessions : 0 }))}
            max={1}
            format={(v) => percent(v)}
          />
        </Card>
        <Card className="p-5 md:p-6">
          <PanelTitle title="Activités pratiquées" description="Nombre de sessions par activité." />
          <Bars
            items={d.activities.map((a) => ({ id: a.id, label: a.label, value: a.count }))}
            max={Math.max(...d.activities.map((a) => a.count))}
            format={(v) => `${v} sessions`}
          />
        </Card>
      </div>
    </>
  );
}
