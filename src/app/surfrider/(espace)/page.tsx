import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Download, HeartPulse, Info, Megaphone, Waves } from "lucide-react";
import { includeDemoPref, requireStaff } from "@/lib/auth";
import { getDashboard, listReports, requestTime } from "@/lib/data";
import { num, percent } from "@/lib/format";
import { ActivityChart } from "../_components/ActivityChart";
import { PeriodSelect } from "../_components/PeriodSelect";
import { DemoToggle } from "../_components/DashActions";
import { DemoNotice } from "../_components/ui";
import { OceanImpact } from "../_components/OceanImpact";

export const metadata: Metadata = { title: "Tableau de bord Surfrider" };

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const monthLabel = (key: string) => `${MONTHS.at(Number(key.slice(5, 7)) - 1)} ${key.slice(0, 4)}`;

export default function SurfriderPage({ searchParams }: PageProps<"/surfrider">) {
  return <Suspense fallback={<OverviewSkeleton />}><Overview searchParams={searchParams} /></Suspense>;
}

async function Overview({ searchParams }: { searchParams: PageProps<"/surfrider">["searchParams"] }) {
  const [params, staff, includeDemo, now] = await Promise.all([searchParams, requireStaff("/surfrider"), includeDemoPref(), requestTime()]);
  const period = params.periode === "6" ? 6 : 12;
  const [d, reports] = await Promise.all([getDashboard(now, includeDemo, period), listReports(includeDemo, 3)]);
  const t = d.totals;
  const periodTotal = d.months.reduce((sum, month) => sum + month.inSeason + month.offSeason, 0);
  const inSeason = d.months.reduce((sum, month) => sum + month.inSeason, 0);
  const offSeason = periodTotal - inSeason;
  const watch = d.spots.filter((spot) => spot.followedUp > 0 && spot.withSymptoms / spot.followedUp >= 0.1);
  const stats = [
    { label: "Sessions partagées", value: num(t.sessions, 0), note: "Toutes activités confondues" },
    { label: "Heures dans l’eau", value: num(t.hours, 0), unit: "h", note: "Cumul des sessions" },
    { label: "Suivi santé", value: t.followedUp ? percent(t.withSymptoms / t.followedUp) : "—", note: `${num(t.withSymptoms, 0)} avec symptômes / ${num(t.followedUp, 0)} suivies` },
    { label: "Surfeurs engagés", value: num(t.surfers, 0), note: "Profils ayant partagé une session" },
  ];
  const distribution = [
    { label: "En saison", value: inSeason, color: "#357b57" },
    { label: "Hors saison", value: offSeason, color: "#3d6ca8" },
    { label: "Signalements", value: t.reports, color: "#c58828" },
    { label: "Spots suivis", value: d.spots.length, color: "#6b7280" },
  ];
  const quickLinks = [
    { href: "/surfrider/sessions", title: "Explorer les sessions", description: "Retrouvez les sessions partagées et filtrez par spot ou par saison.", Icon: Waves },
    { href: "/surfrider/sante", title: "Suivre la santé des surfeurs", description: "Consultez les symptômes déclarés après une session dans l’eau.", Icon: HeartPulse },
    { href: "/surfrider/exports", title: "Exporter vos données", description: "Téléchargez les données anonymisées pour vos analyses.", Icon: Download },
  ];

  return (
    <div className="dash-overview">
      <header className="dash-overview-header">
        <div>
          <h1>Bonjour, {staff.name}</h1>
          <p>{watch.length ? `${watch.length} spot${watch.length > 1 ? "s" : ""} à surveiller. Voici les dernières nouvelles de votre communauté.` : "Tout est à jour. Voici les dernières nouvelles de votre communauté."}</p>
        </div>
        <div className="dash-overview-actions">
          <Suspense><PeriodSelect value={period} /></Suspense>
          <Link href="/surfrider/exports" className="dash-primary"><Download aria-hidden="true" className="size-[17px]" />Exporter les données</Link>
        </div>
      </header>

      <section className="dash-metrics" aria-label="Chiffres clés, toutes périodes">
        <dl className="dash-metrics-grid">
          {stats.map((stat) => (
            <div key={stat.label} className="dash-metric">
              <dt>{stat.label}</dt>
              <dd className="dash-metric-value">{stat.value}{stat.unit && <span>{stat.unit}</span>}</dd>
              <dd className="dash-metric-note">{stat.note}</dd>
            </div>
          ))}
        </dl>
        <details className="dash-metrics-help">
          <summary><Info aria-hidden="true" className="size-4" /><span>Comment les indicateurs sont calculés</span><svg aria-hidden="true" className="size-3.5" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg></summary>
          <div className="dash-metrics-explanation">
            <p>Les chiffres clés cumulent les données partagées, toutes périodes confondues. Le suivi santé indique la part des sessions suivies avec au moins un symptôme déclaré. La période sélectionnée s’applique au graphique et aux sessions en saison et hors saison.</p>
            <p>La saison de surveillance officielle va de juin à septembre. {percent(t.sessions ? t.offSeasonSessions / t.sessions : 0)} des sessions ont été partagées hors saison.</p>
            <DemoToggle includeDemo={includeDemo} />
          </div>
        </details>
      </section>

      <DemoNotice demo={t.demoSessions} total={t.sessions} includeDemo={includeDemo} />

      <div className="dash-panels">
        <section className="dash-panel dash-activity-panel" aria-labelledby="activity-title">
          <div className="dash-panel-heading">
            <div><h2 id="activity-title">Activité des sessions</h2><p>{period} derniers mois</p></div>
            <Link href="/surfrider/frequentation" className="dash-text-link">Ouvrir les statistiques</Link>
          </div>
          <dl className="dash-distribution">
            {distribution.map((item) => (
              <div key={item.label}>
                <dt><span aria-hidden="true" style={{ background: item.color }} />{item.label}</dt>
                <dd>{num(item.value, 0)}</dd>
              </div>
            ))}
          </dl>
          <div className="dash-activity-chart">
            {periodTotal > 0 ? <ActivityChart months={d.months} /> : <p className="dash-empty">Aucune donnée pour cette période</p>}
          </div>
          <p className="dash-chart-caption">{monthLabel(d.months[0].month)} – {monthLabel(d.months.at(-1)!.month)}<span>{num(periodTotal, 0)} sessions partagées</span></p>
        </section>

        <section className="dash-panel dash-recent-panel" aria-labelledby="recent-title">
          <div className="dash-panel-heading">
            <h2 id="recent-title">Activité récente</h2>
            <Link href="/surfrider/signalements" className="dash-text-link">Signalements</Link>
          </div>
          {reports.length ? (
            <ul className="dash-recent-list">
              {reports.map((report) => (
                <li key={report._id}>
                  <Link href="/surfrider/signalements" className="dash-recent-item">
                    <span className="dash-recent-icon"><Megaphone aria-hidden="true" className="size-[18px]" strokeWidth={1.6} /></span>
                    <span className="min-w-0"><span className="block text-sm font-medium text-d-ink">Signalement reçu</span><span className="mt-1 block truncate text-sm text-d-muted">{report.spot?.name ?? "Spot non renseigné"}</span>{report.demo && <span className="mt-1 block text-xs text-d-subtle">Démonstration</span>}</span>
                    <time dateTime={report.createdAt.toISOString()}>{report.createdAt.toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" })}</time>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <div className="dash-recent-empty"><span className="dash-recent-icon"><Waves aria-hidden="true" className="size-5" /></span><p>Aucun signalement pour le moment</p><span>Les nouvelles observations apparaîtront ici.</span></div>}
          <Link href="/surfrider/sante" className="dash-watch-summary"><span className="dash-watch-icon"><HeartPulse aria-hidden="true" className="size-[18px]" /></span><span><span className="block text-sm font-medium text-d-ink">{watch.length ? `${watch.length} spot${watch.length > 1 ? "s" : ""} à surveiller` : "Le suivi santé en un coup d’œil"}</span><span className="mt-1 block text-xs text-d-muted">{watch.length ? "Au moins 10 % des sessions suivies avec symptômes" : `${num(t.followedUp, 0)} sessions avec un suivi de santé`}</span></span></Link>
        </section>
      </div>

      <section className="dash-next" aria-labelledby="next-title">
        <h2 id="next-title">Aller plus loin</h2>
        <div className="dash-quick-grid">
          {quickLinks.map(({ href, title, description, Icon }) => (
            <Link key={href} href={href} className="dash-quick-card"><span className="dash-quick-icon"><Icon aria-hidden="true" className="size-5" strokeWidth={1.6} /></span><span><h3>{title}</h3><p>{description}</p></span></Link>
          ))}
        </div>
      </section>
      <OceanImpact data={d.ocean} />
    </div>
  );
}

function OverviewSkeleton() {
  return <div aria-hidden="true" className="space-y-7"><div className="h-20 w-72 animate-pulse rounded-xl bg-d-surface" /><div className="h-36 animate-pulse rounded-2xl bg-d-surface" /><div className="h-80 animate-pulse rounded-2xl bg-d-surface" /></div>;
}
