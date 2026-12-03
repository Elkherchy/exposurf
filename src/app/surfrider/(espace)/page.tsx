import { Suspense } from "react";
import type { Metadata } from "next";
import { DemoToggle } from "../_components/DashActions";
import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { includeDemoPref, requireStaff } from "@/lib/auth";
import { getDashboard, requestTime } from "@/lib/data";
import { num, percent } from "@/lib/format";
import { ActivityChart } from "../_components/ActivityChart";
import { PeriodSelect } from "../_components/PeriodSelect";
import { Card, DemoNotice, PageTitle, PanelTitle, StatStrip, dashPrimary } from "../_components/ui";

export const metadata: Metadata = { title: "Espace Surfrider" };

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const monthLabel = (key: string) => `${MONTHS.at(Number(key.slice(5, 7)) - 1)} ${key.slice(0, 4)}`;

export default function SurfriderPage({ searchParams }: PageProps<"/surfrider">) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Gate searchParams={searchParams} />
    </Suspense>
  );
}

async function Gate({ searchParams }: { searchParams: PageProps<"/surfrider">["searchParams"] }) {
  const params = await searchParams;
  await requireStaff("/surfrider");
  return <Overview includeDemo={await includeDemoPref()} period={params.periode === "6" ? 6 : 12} />;
}

async function Overview({ includeDemo, period }: { includeDemo: boolean; period: 6 | 12 }) {
  const d = await getDashboard(await requestTime(), includeDemo, period);
  const t = d.totals;
  const periodTotal = d.months.reduce((sum, m) => sum + m.inSeason + m.offSeason, 0);
  const watch = d.spots
    .filter((s) => s.followedUp > 0)
    .map((s) => ({ ...s, rate: s.withSymptoms / s.followedUp }))
    .sort((a, b) => b.rate - a.rate || b.meanRisk - a.meanRisk);
  const flagged = watch.filter((s) => s.rate >= 0.1).length;

  return (
    <>
      <PageTitle
        title="Tableau de bord"
        subtitle="Surfrider Foundation"
        description="Une vue d’ensemble des sessions partagées par les surfeurs et de la qualité de l’eau qu’ils observent."
        actions={
          <>
            <DemoToggle includeDemo={includeDemo} />
            <Link href="/surfrider/exports" className={dashPrimary}>
              <Download aria-hidden="true" className="size-4" />
              Exporter les données
            </Link>
          </>
        }
      />

      <DemoNotice demo={t.demoSessions} total={t.sessions} includeDemo={includeDemo} />

      <StatStrip
        items={[
          { label: "Sessions", value: num(t.sessions, 0), note: "Cumul, toutes activités" },
          { label: "Heures dans l’eau", value: num(t.hours, 0), note: "Cumul des sessions" },
          { label: "Surfeurs", value: num(t.surfers, 0), note: "Profils ayant partagé" },
          { label: "Hors saison", value: percent(t.sessions ? t.offSeasonSessions / t.sessions : 0), note: "Sessions d’octobre à mai" },
          {
            label: "Avec symptômes",
            value: percent(t.followedUp ? t.withSymptoms / t.followedUp : 0),
            note: `Sur ${num(t.followedUp, 0)} sessions suivies`,
          },
          { label: "Signalements", value: num(t.reports, 0), note: "Pollutions observées" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="p-5 md:p-6">
          <PanelTitle
            id="activity-title"
            title="Activité des sessions"
            description="La période s’applique au graphique."
            action={
              <Suspense>
                <PeriodSelect value={period} />
              </Suspense>
            }
          />
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <p>
              <span className="text-[1.75rem] font-semibold tracking-[-0.01em] text-d-ink tabular">{num(periodTotal, 0)}</span>
              <span className="ml-2 text-sm text-d-muted">sessions partagées</span>
            </p>
            <p className="text-sm text-d-muted">
              {monthLabel(d.months[0].month)} – {monthLabel(d.months.at(-1)!.month)}
            </p>
          </div>
          <ActivityChart months={d.months} />
        </Card>

        <Card className="flex flex-col p-5 md:p-6">
          <PanelTitle id="watch-title" title="À surveiller" description="Spots où les surfeurs déclarent le plus de symptômes." />
          <Link href="/surfrider/sessions?symptoms=1" className="group mb-4 flex items-baseline justify-between gap-3">
            <span>
              <span className="text-[1.75rem] font-semibold text-d-ink tabular">{flagged}</span>
              <span className="ml-2 text-sm text-d-muted">spots au-dessus de 10 % de symptômes</span>
            </span>
            <ArrowRight aria-hidden="true" className="size-5 text-d-blue transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
          <ul className="flex flex-col divide-y divide-d-line">
            {watch.slice(0, 4).map((s) => (
              <li key={s.spot._id} className="py-3.5">
                <Link href={`/surfrider/sessions?spot=${s.spot._id}`} className="block hover:text-d-blue">
                  <span className="block text-sm font-medium text-d-ink">{s.spot.name}</span>
                  <span className="mt-1 block text-xs text-d-muted">
                    {percent(s.rate)} des sessions suivies avec symptômes, risque moyen {s.meanRisk}/100
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/surfrider/sante" className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-d-blue hover:underline">
            Voir la santé des surfeurs
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Card>
      </div>

    </>
  );
}

function OverviewSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <div className="h-16 w-72 animate-pulse rounded-lg bg-d-surface" />
      <div className="h-24 animate-pulse rounded-[14px] bg-d-surface" />
      <div className="h-96 animate-pulse rounded-[14px] bg-d-surface" />
    </div>
  );
}
