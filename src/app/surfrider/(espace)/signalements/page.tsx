import { Suspense } from "react";
import type { Metadata } from "next";
import { DemoToggle } from "../../_components/DashActions";
import { includeDemoPref, requireStaff } from "@/lib/auth";
import { listReports } from "@/lib/data";
import { POLLUTIONS, labelOf } from "@/lib/domain";
import { TIMEZONE } from "@/lib/forecast";
import { Badge, Card, PageTitle } from "../../_components/ui";

export const metadata: Metadata = { title: "Signalements — Espace Surfrider" };

export default function ReportsPage() {
  return (
    <Suspense fallback={<div aria-hidden="true" className="h-96 animate-pulse rounded-[14px] bg-d-surface" />}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  await requireStaff("/surfrider/signalements");
  const includeDemo = await includeDemoPref();
  const reports = await listReports(includeDemo, 150);

  return (
    <>
      <PageTitle
        title="Signalements"
        subtitle="Surfrider Foundation"
        description="Les pollutions observées par les surfeurs, avec ou sans session. Un signalement relève le niveau de risque du spot pendant 48 h."
        actions={
          <DemoToggle includeDemo={includeDemo} />
        }
      />
      <Card className="p-5 md:p-6">
        <div className="overflow-x-auto rounded-lg border border-d-line">
          <table className="w-full min-w-[48rem] text-left text-sm">
            <thead className="bg-d-surface text-[13px] text-d-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Date</th>
                <th scope="col" className="px-4 py-3 font-medium">Spot</th>
                <th scope="col" className="px-4 py-3 font-medium">Pollution</th>
                <th scope="col" className="px-4 py-3 font-medium">Précisions</th>
                <th scope="col" className="px-4 py-3 font-medium">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-d-line">
              {reports.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-d-muted">
                    Aucun signalement pour l’instant.
                  </td>
                </tr>
              ) : (
                reports.map((r) => (
                  <tr key={r._id} className="bg-d-card transition-colors hover:bg-d-surface/60">
                    <td className="px-4 py-3 whitespace-nowrap tabular">
                      {r.createdAt.toLocaleDateString("fr-FR", { timeZone: TIMEZONE, day: "numeric", month: "short", year: "numeric" })}
                    </td>
                    <th scope="row" className="px-4 py-3 font-medium text-d-ink">
                      {r.spot?.name ?? r.spotId}
                      <span className="block text-xs font-normal text-d-muted">{r.spot?.city}</span>
                    </th>
                    <td className="px-4 py-3">
                      <span className="flex flex-wrap gap-1.5">
                        {r.types.map((t) => (
                          <Badge key={t} tone="warning">
                            {labelOf(POLLUTIONS, t)}
                          </Badge>
                        ))}
                      </span>
                    </td>
                    <td className="max-w-md px-4 py-3 text-d-muted">{r.comment ?? "–"}</td>
                    <td className="px-4 py-3">{r.demo ? <Badge tone="neutral">Démo</Badge> : <Badge>Réel</Badge>}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-d-muted">
          {reports.length} signalement{reports.length > 1 ? "s" : ""}, du plus récent au plus ancien.
        </p>
      </Card>
    </>
  );
}
