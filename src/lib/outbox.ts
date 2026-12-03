/**
 * Stockage local côté navigateur :
 *  - la session en cours (chronomètre) et la session terminée à décrire ;
 *  - la file d'envoi hors ligne (sur la plage, le réseau est souvent faible).
 */

import type { ConditionsSnapshot, SessionDoc } from "./domain";

export interface ActiveSession {
  clientId: string;
  spotId: string;
  startedAt: string;
  tracking?: SessionDoc["tracking"];
  conditions?: ConditionsSnapshot;
}

export interface FinishedSession extends ActiveSession {
  endedAt: string;
}

const ACTIVE = "es_active";
const FINISHED = "es_finished";
const OUTBOX = "es_outbox";
const LAST_PREFS = "es_last_prefs";

const read = <T,>(key: string): T | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};
const write = (key: string, value: unknown) => window.localStorage.setItem(key, JSON.stringify(value));

export const getActive = () => read<ActiveSession>(ACTIVE);
export const setActive = (s: ActiveSession) => write(ACTIVE, s);
export const clearActive = () => window.localStorage.removeItem(ACTIVE);

export const getFinished = () => read<FinishedSession>(FINISHED);
export const setFinished = (s: FinishedSession) => write(FINISHED, s);
export const clearFinished = () => window.localStorage.removeItem(FINISHED);

export interface LastPrefs {
  activity?: string;
  products?: string[];
}
export const getLastPrefs = () => read<LastPrefs>(LAST_PREFS) ?? {};
export const setLastPrefs = (prefs: LastPrefs) => write(LAST_PREFS, prefs);

type Outbox = { body: { clientId: string }; queuedAt: string }[];

function enqueue(body: { clientId: string }) {
  const outbox = read<Outbox>(OUTBOX) ?? [];
  if (!outbox.some((item) => item.body.clientId === body.clientId)) {
    outbox.push({ body, queuedAt: new Date().toISOString() });
    write(OUTBOX, outbox);
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    public details?: { path: string; message: string }[],
  ) {
    super(message);
  }
}

/** Envoie une session ; garde-la dans la file si le réseau ou le serveur ne répond pas. */
export async function postSession(body: { clientId: string }): Promise<{ status: "sent"; data: unknown } | { status: "queued" }> {
  let response: Response;
  try {
    response = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    enqueue(body);
    return { status: "queued" };
  }
  if (response.status >= 500) {
    enqueue(body);
    return { status: "queued" };
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.error ?? "Envoi impossible", data.details);
  return { status: "sent", data };
}

export async function flushOutbox(): Promise<number> {
  const outbox = read<Outbox>(OUTBOX) ?? [];
  if (outbox.length === 0 || !navigator.onLine) return 0;
  const remaining: Outbox = [];
  let sent = 0;
  for (const item of outbox) {
    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.body),
      });
      if (response.ok) sent++;
      else if (response.status >= 500) remaining.push(item);
      // 4xx : donnée invalide ou profil supprimé, on abandonne l'élément.
    } catch {
      remaining.push(item);
    }
  }
  write(OUTBOX, remaining);
  return sent;
}

export const pendingCount = () => (read<Outbox>(OUTBOX) ?? []).length;
