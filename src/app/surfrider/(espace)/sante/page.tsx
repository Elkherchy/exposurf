import { Suspense } from "react";
import type { Metadata } from "next";
import { DemoToggle } from "../../_components/DashActions";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { includeDemoPref, requireStaff } from "@/lib/auth";
import { getDashboard, requestTime } from "@/lib/data";
import { num, percent } from "@/lib/format";
import { OceanImpact } from "../../_components/OceanImpact";
import { Bars, Card, DemoNotice, PageSkeleton, PageTitle, PanelTitle, QualityBadge, StatStrip } from "../../_components/ui";

export const metadata: Metadata = { title: "Santé — Espace Surfrider" };

export default function HealthPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  await requireStaff("/surfrider/sante");
  const includeDemo = await includeDemoPref();
  const d = await getDashboard(await requestTime(), includeDemo);
  const t = d.totals;
  const bySpot = d.spots
    .filter((s) => s.followedUp > 0)
    .map((s) => ({ ...s, rate: s.withSymptoms / s.followedUp }))
    .sort((a, b) => b.rate - a.rate);

  return (
    <>
      <PageTitle
        title="Santé des surfeurs"
        subtitle="Surfrider Foundation"
        description="Les symptômes déclarés à J+1 et J+2 par les surfeurs qui ont accepté le suivi santé. Données de santé, partagées sans identifiant."
        actions={
          <DemoToggle includeDemo={includeDemo} />
        }
      />
      <DemoNotice demo={t.demoSessions} total={t.sessions} includeDemo={includeDemo} />
      <OceanImpact data={d.ocean} healthOnly />

      <StatStrip
        items={[
          { label: "Sessions suivies", value: num(t.followedUp, 0), note: "Réponse à J+1 ou J+2" },
          { label: "Avec symptômes", value: num(t.withSymptoms, 0), note: percent(t.followedUp ? t.withSymptoms / t.followedUp : 0) },
          { label: "Consultation médicale", value: num(d.sawDoctor, 0), note: "Déclarée par le surfeur" },
          { label: "Taux de suivi", value: percent(t.sessions ? t.followedUp / t.sessions : 0), note: "Des sessions partagées" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card className="p-5 md:p-6">
          <PanelTitle title="Symptômes déclarés" description="Nombre de sessions concernées." />
          <Bars
            items={d.symptoms.map((s) => ({ id: s.id, label: s.label, value: s.count }))}
            max={Math.max(...d.symptoms.map((s) => s.count))}
            format={(v) => `${v} sessions`}
          />
        </Card>

        <Card className="p-5 md:p-6">
          <PanelTitle
            title="Taux de symptômes par spot"
            description="Part des sessions suivies où un symptôme a été déclaré."
            action={
              <Link href="/surfrider/sessions?symptoms=1" className="inline-flex items-center gap-1.5 text-sm font-medium text-d-blue hover:underline">
                Sessions concernées
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            }
          />
          <div className="overflow-x-auto rounded-lg border border-d-line">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead className="bg-d-surface text-[13px] text-d-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Spot</th>
                  <th scope="col" className="px-4 py-3 font-medium">Classement</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Suivies</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Avec symptômes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-d-line tabular">
                {bySpot.map((s) => (
                  <tr key={s.spot._id} className="bg-d-card">
                    <th scope="row" className="px-4 py-3 font-medium text-d-ink">
                      {s.spot.name}
                      <span className="block text-xs font-normal text-d-muted">{s.spot.city}</span>
                    </th>
                    <td className="px-4 py-3">
                      <QualityBadge quality={s.spot.qsb.quality} />
                    </td>
                    <td className="px-4 py-3 text-right">{s.followedUp}</td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center gap-3">
                        <span className="hidden h-1.5 w-20 rounded-full bg-d-surface sm:block" aria-hidden="true">
                          <span className="block h-full rounded-full bg-d-blue" style={{ width: `${Math.max(3, s.rate * 100)}%` }} />
                        </span>
                        {percent(s.rate)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
