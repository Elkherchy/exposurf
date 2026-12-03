import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Download, SlidersHorizontal } from "lucide-react";
import { includeDemoPref, requireStaff } from "@/lib/auth";
import { getDashboard, getSpots, requestTime } from "@/lib/data";
import { num } from "@/lib/format";
import { Card, PageTitle, StatStrip, dashPrimary, dashSecondary } from "../../_components/ui";

export const metadata: Metadata = { title: "Exports — Espace Surfrider" };

const REPORTS = [
  { id: "all", title: "Toutes les sessions", detail: "Une ligne par session : spot, horaires, fréquentation, produits, pollutions, conditions, risque, symptômes.", extra: {} },
  { id: "off", title: "Sessions hors saison de surveillance", detail: "D’octobre à mai, quand aucun contrôle officiel n’a lieu.", extra: { season: "off" } },
  { id: "symptoms", title: "Sessions suivies de symptômes", detail: "Otites, gastro-entérites, irritations déclarées à J+1 ou J+2.", extra: { symptoms: "1" } },
  { id: "real", title: "Sessions réelles uniquement", detail: "Sans les données de démonstration générées pour la Nuit de l’Info.", extra: { demo: "0" } },
] as const;

const control =
  "h-10 w-full rounded-lg border border-d-line bg-d-card px-3 text-sm text-d-ink outline-none transition-[border-color,box-shadow] focus:border-d-blue focus:ring-3 focus:ring-d-blue/15";

export default function ExportsPage({ searchParams }: PageProps<"/surfrider/exports">) {
  return (
    <Suspense fallback={<div aria-hidden="true" className="h-96 animate-pulse rounded-[14px] bg-d-surface" />}>
      <Gate searchParams={searchParams} />
    </Suspense>
  );
}

const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

async function Gate({ searchParams }: { searchParams: PageProps<"/surfrider/exports">["searchParams"] }) {
  const params = await searchParams;
  await requireStaff("/surfrider/exports");

  const from = str(params.from);
  const to = str(params.to);
  const spot = str(params.spot);
  const includeDemo = await includeDemoPref();
  const [d, spots] = await Promise.all([getDashboard(await requestTime(), includeDemo), getSpots()]);
  const t = d.totals;
  const filtersOn = Boolean(from || to || spot);

  const href = (format: "csv" | "json" | "pdf", extra: Record<string, string>) => {
    const p = new URLSearchParams({ format, demo: includeDemo ? "1" : "0", ...extra });
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    if (spot) p.set("spot", spot);
    return `/api/export?${p}`;
  };

  return (
    <>
      <PageTitle
        title="Exports"
        subtitle="Téléchargez les sessions pour l’expertise et le plaidoyer européen."
        actions={
          <details className="group relative">
            <summary className={`${dashSecondary} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              Filtres
              {filtersOn && <span className="rounded-full bg-d-blue px-1.5 text-[11px] text-white">•</span>}
            </summary>
            <form
              method="get"
              className="absolute right-0 z-20 mt-2 grid w-80 gap-3 rounded-[14px] border border-d-line bg-d-card p-4 shadow-[0_24px_80px_#03257924]"
            >
              <label className="flex flex-col gap-1.5 text-xs text-d-muted">
                Du
                <input type="date" name="from" defaultValue={from} className={control} />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-d-muted">
                Au
                <input type="date" name="to" defaultValue={to} className={control} />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-d-muted">
                Spot
                <select name="spot" defaultValue={spot} className={control}>
                  <option value="">Tous les spots</option>
                  {spots.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex justify-end gap-2 pt-1">
                <Link href="/surfrider/exports" className={dashSecondary}>
                  Effacer
                </Link>
                <button type="submit" className={dashPrimary}>
                  Appliquer
                </button>
              </div>
            </form>
          </details>
        }
      />

      <p className="mb-6 text-[15px] text-d-muted">
        Les dates filtrent le début des sessions. Une ligne par session, sans pseudo ni identifiant de surfeur. CSV au format
        Excel français (séparateur « ; »).
        {filtersOn && (
          <span className="ml-1 text-d-ink">
            Filtre actif{from && ` du ${from}`}
            {to && ` au ${to}`}
            {spot && `, ${spots.find((s) => s._id === spot)?.name ?? spot}`}.
          </span>
        )}
      </p>

      <StatStrip
        items={[
          { label: "Sessions", value: num(t.sessions, 0) },
          { label: "Hors saison", value: num(t.offSeasonSessions, 0) },
          { label: "Avec symptômes", value: num(t.withSymptoms, 0) },
          { label: "Signalements", value: num(t.reports, 0) },
        ]}
      />

      <Card className="mb-6 flex flex-wrap items-center justify-between gap-5 p-5 md:p-6"><div><h2 className="text-xl font-semibold text-d-ink">Rapport de plaidoyer européen</h2><p className="mt-2 max-w-xl text-sm text-d-muted">Synthèse PDF des sessions, de la pratique hivernale et des symptômes, avec effectifs et limites méthodologiques. Vos filtres de dates et de spot s’appliquent. Données réelles uniquement.</p></div><a href={href("pdf", { demo: "0" })} className={dashPrimary}><Download aria-hidden="true" className="size-4" />Générer le rapport PDF</a></Card>

      <Card className="overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-d-surface text-[13px] text-d-muted">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">Rapport</th>
              <th scope="col" className="px-5 py-3 text-right font-medium">Télécharger</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-d-line">
            {REPORTS.map((r) => (
              <tr key={r.id} className="transition-colors hover:bg-d-surface/60">
                <th scope="row" className="px-5 py-4 font-normal">
                  <span className="block font-medium text-d-ink">{r.title}</span>
                  <span className="mt-0.5 block text-xs text-d-muted">{r.detail}</span>
                </th>
                <td className="px-5 py-4">
                  <span className="flex justify-end gap-2">
                    {(["csv", "json"] as const).map((format) => (
                      <a
                        key={format}
                        href={href(format, r.extra)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-d-blue-soft px-3.5 text-xs font-semibold text-d-blue uppercase transition-colors hover:bg-d-blue hover:text-white"
                      >
                        <Download aria-hidden="true" className="size-3.5" />
                        {format}
                        <span className="sr-only"> : {r.title}</span>
                      </a>
                    ))}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
