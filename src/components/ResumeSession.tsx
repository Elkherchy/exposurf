"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { getFinished } from "@/lib/outbox";
import { useLiveData } from "@/lib/use-live-data";
import type { RemoteDraft } from "@/lib/reminders";
const subscribe = (callback: () => void) => { window.addEventListener("storage", callback); return () => window.removeEventListener("storage", callback); };

export function ResumeSession() {
  const localId = useSyncExternalStore(subscribe, () => getFinished()?.clientId ?? null, () => null);
  const { data, error } = useLiveData<{ drafts: RemoteDraft[] }>("/api/session-drafts");
  return <div>
    {localId && <Link href="/session/fiche" className="panel mb-4 block border-primary/50 p-5"><span className="block font-medium">Votre session attend ses trois cartes</span><span className="mt-1 block text-sm text-ink-muted">Reprendre la fiche sauvegardée sur cet appareil.</span></Link>}
    {data?.drafts.filter((draft) => draft._id !== localId).map((draft) => <Link key={draft._id} href={`/session/fiche?session=${encodeURIComponent(draft._id)}`} className="panel mb-4 block p-5"><span className="block font-medium">Session du {new Date(draft.endedAt).toLocaleDateString("fr-FR")} à compléter</span><span className="mt-1 block text-sm text-ink-muted">Horaires sauvegardés sur le serveur · reprendre les trois cartes.</span></Link>)}
    {error && <p className="mb-4 text-sm text-ink-muted">Les sessions sauvegardées sur le serveur ne peuvent pas être actualisées pour le moment.</p>}
  </div>;
}
