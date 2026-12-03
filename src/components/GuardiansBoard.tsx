"use client";

import { Shield, Trophy } from "lucide-react";
import { useLiveData } from "@/lib/use-live-data";
import type { getGuardians } from "@/lib/guardians";

export function GuardiansBoard({ spotId, name, initial }: { spotId: string; name: string; initial: Awaited<ReturnType<typeof getGuardians>> }) {
  const { data, error } = useLiveData(`/api/spots/${encodeURIComponent(spotId)}/guardians`, initial);
  const { leaders, mine } = data ?? initial;
  return <section aria-labelledby={`guardians-${spotId}`} className="panel guardians-card my-8 overflow-hidden">
    <div className="flex items-center gap-4 border-b border-line p-5"><Shield aria-hidden="true" className="size-8 text-primary-ink" /><div><p className="text-sm text-primary-ink">Ride for the Ocean</p><h2 id={`guardians-${spotId}`} className="text-xl font-medium">Les gardiens de {name}</h2></div></div>
    {leaders.length ? <ol className="divide-y divide-line">{leaders.map((g) => <li key={g.rank} className={`flex items-center gap-4 px-5 py-4 ${g.mine ? "bg-primary/10" : ""}`}><Trophy aria-hidden="true" className="size-5 text-primary-ink" /><span className="font-mono text-sm">{g.rank}</span><span className="flex-1 font-medium">{g.label}{g.rank === 1 ? " · Gardien local" : ""}</span><span className="font-mono text-sm">{g.points} pts</span></li>)}</ol> : <p className="p-5 text-ink-muted">Le spot attend ses premiers gardiens. Votre prochaine session compte.</p>}
    <p className="border-t border-line p-5 text-sm text-ink-muted">{mine ? `Votre rang : ${mine.rank}, ${mine.points} points. ` : ""}10 points pour une session, 5 pour un signalement, une fois par jour et par spot. Classement anonyme, hors démonstration.</p>
    {error && <p role="status" className="px-5 pb-4 text-sm text-ink-muted">Le classement ne peut pas être actualisé pour le moment.</p>}
  </section>;
}
