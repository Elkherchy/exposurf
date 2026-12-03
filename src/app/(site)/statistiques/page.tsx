import { Suspense } from "react";
import type { Metadata } from "next";
import { audienceStats, requestTime } from "@/lib/data";
import { PageHeader, PageShell, SectionHeader, Skeleton } from "@/components/PageShell";

export const metadata: Metadata = { title: "Statistiques de visite" };

const PAGE_LABEL: Record<string, string> = {
  "/": "Accueil (spots)",
  "/session": "Démarrer une session",
  "/session/fiche": "Fiche de session",
  "/session/bilan": "Bilan de session",
  "/moi": "Mon espace",
  "/carte": "Carte",
  "/signaler": "Signaler une pollution",
  "/bienvenue": "Créer son profil",
  "/mentions-legales": "Mentions légales",
  "/confidentialite": "Confidentialité",
  "/statistiques": "Statistiques",
};
const labelOf = (path: string) => PAGE_LABEL[path] ?? (path.startsWith("/spots/") ? `Spot ${path.slice(7)}` : path);

/** Statistiques publiques de la mesure d'audience maison : ce que nous comptons, tel que nous le comptons. */
export default function StatsPage() {
  return (
    <PageShell>
      <PageHeader
        title="Statistiques de visite"
        lead="Un compteur de pages vues par jour, tenu sur notre serveur : ni cookie, ni identifiant, ni adresse IP. Ces chiffres sont publics et se mettent à jour à chaque visite."
      />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Stats />
      </Suspense>
    </PageShell>
  );
}

async function Stats() {
  const stats = await audienceStats(await requestTime(), 30);
  const max = Math.max(1, ...stats.series.map((d) => d.views));
  return (
    <div className="flex flex-col gap-12">
      <dl className="panel grid grid-cols-2 gap-px overflow-hidden bg-line">
        <div className="bg-card px-5 py-5">
          <dt className="text-sm text-ink-muted">Pages vues aujourd’hui</dt>
          <dd data-stat="today" className="mt-2 font-display text-[2rem] leading-none font-medium tracking-display tabular">{stats.today}</dd>
        </div>
        <div className="bg-card px-5 py-5">
          <dt className="text-sm text-ink-muted">Sur 30 jours</dt>
          <dd className="mt-2 font-display text-[2rem] leading-none font-medium tracking-display tabular">{stats.total}</dd>
        </div>
      </dl>

      <section aria-labelledby="days-title">
        <SectionHeader id="days-title" title="Pages vues par jour" description="Les 30 derniers jours, heure de Paris." />
        <div className="panel p-5">
          <ol className="flex h-40 items-end gap-1" aria-label="Pages vues par jour">
            {stats.series.map((d) => (
              <li key={d.day} className="flex h-full flex-1 flex-col justify-end" title={`${d.day} : ${d.views} page${d.views > 1 ? "s" : ""} vue${d.views > 1 ? "s" : ""}`}>
                <span className="sr-only">
                  {d.day} : {d.views}
                </span>
                <span aria-hidden="true" className="block rounded-t-[3px] bg-ink/70" style={{ height: `${Math.max(d.views ? 4 : 1, (d.views / max) * 100)}%` }} />
              </li>
            ))}
          </ol>
          <p className="mt-2 flex justify-between font-mono text-xs text-ink-muted tabular">
            <span>{stats.series[0]?.day}</span>
            <span>{stats.series.at(-1)?.day}</span>
          </p>
        </div>
      </section>

      <div className="grid gap-12 lg:grid-cols-2 lg:gap-10">
        <section aria-labelledby="today-title">
          <SectionHeader id="today-title" title="Aujourd’hui, par page" />
          {stats.todayByPath.length === 0 ? (
            <p className="panel p-5 text-sm text-ink-muted">Aucune page vue aujourd’hui pour l’instant.</p>
          ) : (
            <ul className="panel divide-y divide-line overflow-hidden">
              {stats.todayByPath.map((row) => (
                <li key={row.path} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                  <span className="min-w-0 truncate">{labelOf(row.path)}</span>
                  <span className="font-mono tabular">{row.views}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="top-title">
          <SectionHeader id="top-title" title="Pages les plus vues sur 30 jours" />
          {stats.topPaths.length === 0 ? (
            <p className="panel p-5 text-sm text-ink-muted">Pas encore de visite enregistrée.</p>
          ) : (
            <ul className="panel divide-y divide-line overflow-hidden">
              {stats.topPaths.map((row) => (
                <li key={row.path} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                  <span className="min-w-0 truncate">{labelOf(row.path)}</span>
                  <span className="font-mono tabular">{row.views}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
