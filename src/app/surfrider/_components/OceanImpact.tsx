"use client";

import { useState } from "react";
import Link from "next/link";
import { Snowflake } from "lucide-react";
import type { OceanImpact as ImpactData } from "@/lib/ocean";
import { Card, PanelTitle } from "./ui";
import { useLiveData } from "@/lib/use-live-data";

export function OceanImpact({ data: initialData, healthOnly = false }: { data: ImpactData; healthOnly?: boolean }) {
  const { data: refreshed } = useLiveData<{ ocean: ImpactData }>(`/api/stats?months=${initialData.months.length}`, { ocean: initialData });
  const data = refreshed?.ocean ?? initialData;
  const [spot, setSpot] = useState("all");
  const selected = data.correlations.find((c) => c.id === spot) ?? data.correlations[0];
  const max = Math.max(1, ...data.heatmap.flatMap((r) => r.cells.map((c) => c.sessions)));
  return <div className="my-6 space-y-6">
    {!healthOnly && <Card className="p-5 md:p-6">
      <PanelTitle title="Le vide hivernal" description="Sessions d’octobre à avril mises en regard des symptômes et observations. Période affichée uniquement." />
      <div className="mb-5 flex flex-wrap gap-5 rounded-xl bg-d-blue-soft p-4"><Snowflake aria-hidden="true" className="size-6 text-d-blue" /><p className="text-sm text-d-ink"><strong className="text-2xl tabular">{data.winterSessions}</strong> sessions en période hivernale</p><p className="text-sm text-d-ink"><strong className="text-2xl tabular">{data.winterSymptoms}</strong> suivies de symptômes déclarés</p></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[52rem] border-separate border-spacing-1 text-center text-sm"><caption className="sr-only">Sessions par spot et par mois. Les colonnes d’octobre à avril portent la mention Hiver. Chaque cellule contient sessions, symptômes et observations de pollution.</caption><thead><tr><th scope="col" className="w-36 text-left font-medium">Spot</th>{data.months.map((month) => { const n = Number(month.slice(5, 7)); const winter = n >= 10 || n <= 4; return <th key={month} scope="col" className={`px-1 py-2 font-medium ${winter ? "text-d-blue" : "text-d-muted"}`}>{month.slice(5)}/{month.slice(2, 4)}<span className="block text-xs">{winter ? "Hiver" : "Mai–sept."}</span></th>; })}</tr></thead><tbody>{data.heatmap.map((row) => <tr key={row.id}><th scope="row" className="pr-2 text-left text-sm font-medium"><Link href={`/surfrider/sessions?spot=${row.id}`} className="hover:text-d-blue">{row.name}</Link></th>{row.cells.map((cell, i) => <td key={data.months[i]} className="rounded-lg border border-d-line px-1 py-3" style={{ backgroundColor: cell.sessions ? `rgb(40 105 210 / ${0.08 + cell.sessions / max * 0.26})` : undefined }}><span className="block font-semibold tabular text-d-ink">{cell.sessions || "—"}</span><span className="mt-1 block whitespace-nowrap text-xs text-d-muted"><span className={cell.symptoms ? "font-semibold text-d-ink" : ""}>{cell.symptoms} S</span> · {cell.pollutions + cell.reports} O</span></td>)}</tr>)}</tbody></table></div>
      <p className="mt-4 text-sm text-d-muted">Couleur : nombre de sessions. S : sessions avec symptômes déclarés. O : fiches mentionnant une pollution + signalements séparés (ces observations peuvent se recouper). « Hiver » désigne notre période d’étude ; les dates de surveillance réglementaire varient selon le site.</p>
    </Card>}
    <Card className="p-5 md:p-6">
      <PanelTitle title="Conditions et symptômes à 24–48 h" description="Comparaison descriptive des sessions ayant une réponse santé entre 20 et 60 h après la sortie." />
      <label className="mb-5 flex flex-wrap items-center gap-3 text-sm text-d-ink">Spot<select value={spot} onChange={(e) => setSpot(e.target.value)} className="min-h-11 rounded-lg border border-d-line bg-d-card px-3">{data.correlations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <div className="grid gap-5 md:grid-cols-2">{selected.groups.map((group) => { const rate = group.followed ? group.symptoms / group.followed : null; return <div key={group.label} className="rounded-xl border border-d-line p-4"><div className="flex items-start justify-between gap-3"><p className="text-sm font-medium text-d-ink">{group.label}</p><strong className="font-mono text-lg tabular text-d-blue">{rate === null ? "—" : `${Math.round(rate * 100)} %`}</strong></div><div className="my-3 h-2 overflow-hidden rounded-full bg-d-surface" aria-hidden="true"><span className="block h-full rounded-full bg-d-blue" style={{ width: `${(rate ?? 0) * 100}%` }} /></div><p className="text-sm text-d-muted">{group.symptoms} avec symptômes / {group.followed} suivies{group.followed > 0 && group.followed < 5 ? " · effectif très faible" : ""}{group.followed === 0 ? " · données insuffisantes" : ""}</p></div>; })}</div>
      <p className="mt-5 text-sm leading-relaxed text-d-muted">Pluie cumulée sur les 72 h précédant la session, sans datation précise de l’averse ; valeurs manquantes exclues des groupes de pluie. Fréquentation des bateaux estimée par les participants. Les symptômes sont autodéclarés. Cette comparaison ne démontre pas de lien causal et ne constitue pas un diagnostic.</p>
    </Card>
  </div>;
}
