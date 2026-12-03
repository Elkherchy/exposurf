import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Award, CalendarClock, Megaphone } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getSessionBilan, requestTime } from "@/lib/data";
import { clock, duration, num, shortDay } from "@/lib/format";
import { LEVEL_COPY } from "@/lib/risk";
import type { Badge } from "@/lib/progress";
import { FlagMark } from "@/components/Flag";
import { ShareLinks } from "@/components/ShareLinks";
import { NeedProfile } from "@/components/NeedProfile";
import { PageHeader, PageShell, SectionHeader, Skeleton, primaryButton, secondaryButton } from "@/components/PageShell";

export const metadata: Metadata = { title: "Bilan de session" };

/** Bilan affiché juste après l'envoi de la fiche : ce que la session a donné, et à quoi elle sert pour Surfrider. */
export default function BilanPage({ params }: PageProps<"/session/bilan/[id]">) {
  return (
    <PageShell>
      <Suspense fallback={<Skeleton className="h-[36rem]" />}>
        <Bilan params={params} />
      </Suspense>
    </PageShell>
  );
}

const ordinal = (n: number) => (n === 1 ? "1re" : `${n}e`);

function BadgeRow({ badge, fresh = false }: { badge: Badge; fresh?: boolean }) {
  return (
    <li className="flex items-center gap-4 px-5 py-4">
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-full border ${
          badge.earned ? "border-transparent bg-ink text-canvas" : "border-line-strong text-ink-muted"
        }`}
      >
        <Award aria-hidden="true" className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2 font-medium">
          {badge.label}
          {fresh && <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-medium text-canvas">Nouveau</span>}
        </span>
        <span className="block text-sm text-ink-muted">{badge.hint}</span>
      </span>
      <span className="shrink-0 font-mono text-sm tabular text-ink-muted">
        {badge.value}/{badge.target}
      </span>
    </li>
  );
}

async function Bilan({ params }: { params: PageProps<"/session/bilan/[id]">["params"] }) {
  const [{ id }, user] = await Promise.all([params, getCurrentUser()]);
  if (!user) return <NeedProfile next={`/session/bilan/${id}`} />;
  const bilan = await getSessionBilan(user._id, id, await requestTime());
  if (!bilan) notFound();
  const { session, spot, offSeason } = bilan;
  const level = session.risk.level;
  const spotName = spot ? spot.name : session.spotId;
  const c = session.conditions;
  const conditions = [
    c.waveHeight != null && `houle ${num(c.waveHeight)} m`,
    c.seaTemperature != null && `eau ${num(c.seaTemperature, 0)} °C`,
    c.windSpeed != null && `vent ${num(c.windSpeed, 0)} km/h`,
    c.rain72h != null && `pluie ${num(c.rain72h, 0)} mm sur 72 h`,
  ].filter(Boolean);
  const fresh = new Set(bilan.newBadges.map((b) => b.id));
  const shown = [...bilan.badges].sort((a, b) => Number(fresh.has(b.id)) - Number(fresh.has(a.id)) || Number(b.earned) - Number(a.earned));

  return (
    <>
      <PageHeader
        title="Session enregistrée"
        lead={`${spotName}, ${shortDay(session.startedAt)} de ${clock(session.startedAt)} à ${clock(session.endedAt)}. Merci : la fiche est partie à Surfrider.`}
        actions={
          <Link href="/moi" className={primaryButton}>
            Mon espace
            <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>
        }
      />

      <section aria-labelledby="session-title" className="mb-12">
        <h2 id="session-title" className="sr-only">
          Votre session
        </h2>
        <dl className="panel grid grid-cols-2 gap-px overflow-hidden bg-line md:grid-cols-4">
          <div className="bg-card px-5 py-5">
            <dt className="text-sm text-ink-muted">Dans l’eau</dt>
            <dd className="mt-2 font-display text-[2rem] leading-none font-medium tracking-display tabular">{duration(session.durationMin)}</dd>
          </div>
          <div className="bg-card px-5 py-5">
            <dt className="text-sm text-ink-muted">Exposition</dt>
            <dd className="mt-2 font-display text-[2rem] leading-none font-medium tracking-display tabular">
              {num(session.exposure)}
              <span className="ml-1 font-mono text-xs font-normal text-ink-muted">h-éq.</span>
            </dd>
          </div>
          <div className="bg-card px-5 py-5">
            <dt className="text-sm text-ink-muted">Risque de l’eau</dt>
            <dd className="mt-2 flex items-center gap-2 font-display text-[2rem] leading-none font-medium tracking-display tabular">
              <FlagMark level={level} size={22} />
              {session.risk.score}
              <span className="font-mono text-xs font-normal text-ink-muted">/100</span>
            </dd>
            <dd className="mt-2 text-sm text-ink-muted">{LEVEL_COPY[level].title}</dd>
          </div>
          <div className="bg-card px-5 py-5">
            <dt className="text-sm text-ink-muted">Semaines d’affilée</dt>
            <dd className="mt-2 font-display text-[2rem] leading-none font-medium tracking-display tabular">{bilan.weekStreak}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-ink-muted">
          {conditions.length ? `Conditions relevées pendant la session : ${conditions.join(", ")}. ` : ""}
          {LEVEL_COPY[level].hint}
        </p>
      </section>

      <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
        <section aria-labelledby="impact-title" className="flex flex-col gap-4">
          <SectionHeader id="impact-title" title="À quoi sert votre fiche" />
          <div className="panel p-5 md:p-6">
            <p className="font-display text-[1.5rem] leading-tight font-medium tracking-[-0.02em]">
              {ordinal(bilan.rankOnSpot)} fiche réelle partagée sur {spotName}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              {offSeason
                ? "Nous sommes hors de la saison de surveillance officielle (juin à septembre) : personne n’analyse l’eau en ce moment. Votre fiche est une des rares preuves de ce que vivent les surfeurs l’hiver, et c’est ce que Surfrider présente pour obtenir une surveillance toute l’année."
                : "En saison, l’eau est analysée officiellement. Votre fiche ajoute ce que les analyses ne voient pas : le temps passé dans l’eau, les pollutions observées et, si vous répondez au suivi, votre santé."}
            </p>
          </div>
          {user.consentHealth && (
            <div className="panel flex items-start gap-3 p-5">
              <CalendarClock aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-ink-muted" />
              <p className="text-sm leading-relaxed">
                <span className="font-medium">Suivi santé demain et dans trois jours.</span>{" "}
                <span className="text-ink-muted">Une question dans Mon espace : otite, gastro, irritation, ou rien à signaler. C’est la donnée qui manque le plus à Surfrider.</span>
              </p>
            </div>
          )}
          <div className="panel p-5">
            <p className="mb-3 text-sm font-medium">Donner envie aux autres de remplir leur fiche</p>
            <ShareLinks
              path={`/spots/${session.spotId}`}
              text={`J’ai partagé ma session à ${spotName} avec Surfrider pour suivre la qualité de l’eau toute l’année, avec ExpoSurf`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/signaler" className={secondaryButton}>
              <Megaphone aria-hidden="true" className="size-4" />
              Signaler une pollution
            </Link>
            <Link href="/session" className={secondaryButton}>
              Nouvelle session
            </Link>
          </div>
        </section>

        <section aria-labelledby="badges-title">
          <SectionHeader
            id="badges-title"
            title="Vos objectifs"
            description={
              bilan.newBadges.length
                ? `Cette session vous a fait gagner ${bilan.newBadges.length > 1 ? `${bilan.newBadges.length} objectifs` : "un objectif"}.`
                : bilan.next
                  ? `Prochain objectif : ${bilan.next.label.toLowerCase()} (${bilan.next.value}/${bilan.next.target}).`
                  : "Tous les objectifs sont atteints. Merci !"
            }
          />
          <ul className="panel divide-y divide-line overflow-hidden">
            {shown.map((badge) => (
              <BadgeRow key={badge.id} badge={badge} fresh={fresh.has(badge.id)} />
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
