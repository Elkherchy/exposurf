import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Award } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getSpots, getUserBadges, getUserOverview, requestTime } from "@/lib/data";
import { clock, duration, num, shortDay } from "@/lib/format";
import { LEVEL_COPY } from "@/lib/risk";
import { FlagMark } from "@/components/Flag";
import { NeedProfile } from "@/components/NeedProfile";
import { PageHeader, PageShell, SectionHeader, Skeleton, primaryButton } from "@/components/PageShell";
import { AccountSettings } from "./AccountSettings";
import { SymptomCheck } from "./SymptomCheck";
import { Guardians } from "@/components/Guardians";
import { EnableReminders } from "@/components/SessionReminders";
import { ResumeSession } from "@/components/ResumeSession";
import { LiveAccountStats } from "@/components/LiveAccountStats";

export const metadata: Metadata = { title: "Mon espace" };

export default function MePage({ searchParams }: PageProps<"/moi">) {
  return (
    <PageShell>
      <Suspense fallback={<Skeleton className="h-[36rem]" />}>
        <Me searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

const startCta = (
  <Link href="/session" className={primaryButton}>
    Démarrer une session
    <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
  </Link>
);

async function Me({ searchParams }: { searchParams: PageProps<"/moi">["searchParams"] }) {
  const user = await getCurrentUser();
  if (!user) return <NeedProfile next="/moi" />;
  const now = await requestTime();
  const params = await searchParams;
  const focus = typeof params.session === "string" ? params.session : undefined;
  const [overview, spots, goals] = await Promise.all([getUserOverview(user._id, now, focus), getSpots(), getUserBadges(user._id, now)]);
  const earned = goals.badges.filter((b) => b.earned);
  const spotName = new Map(spots.map((s) => [s._id, s.name]));
  const check = overview.pendingCheck;
  const since = user.createdAt.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  return (
    <>
      <PageHeader
        eyebrow="Votre carnet de bord"
        title={`Bonjour ${user.pseudo}`}
        lead={
          overview.totalSessions === 0
            ? `Membre depuis ${since}. Votre première session aidera Surfrider à surveiller l’eau hors saison.`
            : `${overview.totalSessions} session${overview.totalSessions > 1 ? "s" : ""} partagée${overview.totalSessions > 1 ? "s" : ""} avec Surfrider depuis ${since}.`
        }
        actions={startCta}
      />

      <div className="mb-6"><EnableReminders /></div>
      <ResumeSession />

      {check && user.consentHealth && (
        <div className="mb-12">
          <SymptomCheck
            sessionId={check.session._id}
            day={check.day}
            question={`Comment allez-vous depuis votre session à ${spotName.get(check.session.spotId) ?? "ce spot"}, ${shortDay(check.session.startedAt)} ?`}
          />
        </div>
      )}

      <section aria-labelledby="month-title" className="mb-12">
        <SectionHeader
          id="month-title"
          title="Ce mois-ci"
          description="Exposition : temps dans l’eau pondéré par le risque du spot. Une heure à 60/100 compte 1,6 h-éq."
        />
        <LiveAccountStats initial={overview} />
      </section>

      <section aria-labelledby="goals-title" className="mb-12">
        <SectionHeader
          id="goals-title"
          title="Mes objectifs"
          description={`${earned.length} sur ${goals.badges.length} atteints${goals.next ? `. Prochain : ${goals.next.label.toLowerCase()} (${goals.next.value}/${goals.next.target}).` : "."}`}
        />
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
          {goals.badges.map((badge) => (
            <li key={badge.id} className="flex items-center gap-3 bg-card px-4 py-3.5">
              <span
                className={`flex size-9 shrink-0 items-center justify-center rounded-full border ${
                  badge.earned ? "border-transparent bg-ink text-canvas" : "border-line-strong text-ink-muted"
                }`}
              >
                <Award aria-hidden="true" className="size-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-sm font-medium ${badge.earned ? "text-ink" : "text-ink-muted"}`}>{badge.label}</span>
                <span className="block truncate text-xs text-ink-muted">{badge.hint}</span>
              </span>
              <span className="font-mono text-xs tabular text-ink-muted">
                {badge.earned ? "Atteint" : `${badge.value}/${badge.target}`}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {overview.sessions[0] && <Guardians spotId={overview.sessions[0].spotId} name={spotName.get(overview.sessions[0].spotId) ?? "votre spot"} viewerId={user._id} />}

      <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
        <section aria-labelledby="history-title">
          <SectionHeader
            id="history-title"
            title="Mes sessions"
            description={overview.sessions.length > 30 ? "Les 30 plus récentes." : undefined}
          />
          {overview.sessions.length === 0 ? (
            <div className="panel flex flex-col items-start gap-4 p-6">
              <p className="font-medium">Aucune session pour l’instant</p>
              <p className="-mt-2 text-sm text-ink-muted">
                La prochaine fois que vous allez à l’eau, lancez le chrono : la fiche ne prend que 30 secondes.
              </p>
              {startCta}
            </div>
          ) : (
            <ul className="panel divide-y divide-line overflow-hidden">
              {overview.sessions.slice(0, 30).map((s) => (
                <li key={s._id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 px-5 py-4">
                  <span className="text-ink">
                    <FlagMark level={s.risk.level} size={18} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{spotName.get(s.spotId) ?? s.spotId}</span>
                    <span className="block truncate text-sm text-ink-muted">
                      {shortDay(s.startedAt)} à {clock(s.startedAt)}. {LEVEL_COPY[s.risk.level].title}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-mono text-sm tabular">{duration(s.durationMin)}</span>
                    <span className="block font-mono text-xs text-ink-muted tabular">{num(s.exposure)} h-éq.</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="data-title">
          <SectionHeader id="data-title" title="Mes données" description="Vous gardez la main sur ce que vous partagez." />
          <AccountSettings consentHealth={user.consentHealth} sessionCount={overview.totalSessions} />
        </section>
      </div>
    </>
  );
}
