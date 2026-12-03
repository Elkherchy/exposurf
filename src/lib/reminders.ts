import type { FinishedSession } from "./outbox";

const PENDING = "es_pending_drafts";
type DraftPayload = { clientId: string; spotId: string; startedAt: string; endedAt: string; simulated: boolean };
export interface RemoteDraft { _id: string; spotId: string; startedAt: string; endedAt: string; simulated: boolean }

function queued(): DraftPayload[] {
  try { return JSON.parse(localStorage.getItem(PENDING) ?? "[]") as DraftPayload[]; } catch { return []; }
}
export function forgetQueuedDraft(clientId: string) {
  localStorage.setItem(PENDING, JSON.stringify(queued().filter((d) => d.clientId !== clientId)));
}
async function send(payload: DraftPayload): Promise<"saved" | "retry" | "invalid"> {
  try {
    const response = await fetch("/api/session-drafts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(8000), keepalive: true });
    return response.ok ? "saved" : response.status >= 500 || response.status === 429 ? "retry" : "invalid";
  } catch { return "retry"; }
}

/** Le serveur doit connaître la sortie de l'eau avant de pouvoir rappeler une application fermée. */
export async function saveRemoteSession(session: FinishedSession): Promise<boolean> {
  const payload: DraftPayload = { clientId: session.clientId, spotId: session.spotId, startedAt: session.startedAt, endedAt: session.endedAt, simulated: session.tracking?.source === "watch_demo" };
  localStorage.setItem(PENDING, JSON.stringify([...queued().filter((d) => d.clientId !== payload.clientId), payload]));
  const result = await send(payload);
  if (result !== "retry") forgetQueuedDraft(payload.clientId);
  return result === "saved";
}

export async function flushPendingDrafts() {
  if (!navigator.onLine) return;
  for (const draft of queued()) if (await send(draft) !== "retry") forgetQueuedDraft(draft.clientId);
}

export async function getRemoteDrafts(id?: string): Promise<RemoteDraft[]> {
  const response = await fetch(`/api/session-drafts${id ? `?id=${encodeURIComponent(id)}` : ""}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("Les sessions en attente ne sont pas accessibles pour le moment");
  return (await response.json() as { drafts: RemoteDraft[] }).drafts;
}
