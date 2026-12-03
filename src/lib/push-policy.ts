import { z } from "zod";

export const REMINDER_KINDS = ["session_15m", "health_24h", "health_48h"] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];
const HOUR = 3600_000;

/** Seuls les services Web Push des navigateurs peuvent être appelés, jamais une URL arbitraire. */
export function isPushEndpoint(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.hash && (!url.port || url.port === "443") && (
      ["fcm.googleapis.com", "updates.push.services.mozilla.com", "push.services.mozilla.com", "web.push.apple.com"].includes(url.hostname) ||
      url.hostname.endsWith(".notify.windows.com")
    );
  } catch { return false; }
}

const base64 = (bytes: number) => z.string().regex(/^[A-Za-z0-9_-]+$/).refine((s) => Buffer.from(s, "base64url").length === bytes, "Clé Web Push invalide");
export const pushSubscriptionInput = z.object({
  endpoint: z.string().max(4096).refine(isPushEndpoint, "Service Web Push non pris en charge"),
  expirationTime: z.number().nullable().optional(),
  keys: z.object({ p256dh: base64(65).refine((s) => Buffer.from(s, "base64url")[0] === 4, "Clé elliptique invalide"), auth: base64(16) }),
});

export const finishedDraftInput = z.object({
  clientId: z.string().uuid(),
  spotId: z.string().min(1).max(120),
  startedAt: z.coerce.date(),
  endedAt: z.coerce.date(),
  simulated: z.boolean().default(false),
}).refine((s) => s.endedAt > s.startedAt && s.endedAt.getTime() - s.startedAt.getTime() <= 12 * HOUR, "Horaires invalides (12 h maximum)")
  .refine((s) => s.endedAt.getTime() <= Date.now() + 5 * 60_000 && s.endedAt.getTime() >= Date.now() - 7 * 24 * HOUR, "La session doit dater de moins de sept jours");

export function planReminders(input: { userId: string; sessionId: string; endedAt: Date; consentHealth: boolean; simulated: boolean; needsForm: boolean }, now: Date) {
  if (input.simulated) return [];
  const delays: { kind: ReminderKind; delay: number; expires: number }[] = [
    ...(input.needsForm ? [{ kind: "session_15m" as const, delay: HOUR / 4, expires: 24 * HOUR }] : []),
    ...(input.consentHealth ? [{ kind: "health_24h" as const, delay: 24 * HOUR, expires: 48 * HOUR }, { kind: "health_48h" as const, delay: 48 * HOUR, expires: 7 * 24 * HOUR }] : []),
  ];
  return delays.map(({ kind, delay, expires }) => ({
    _id: `${input.userId}:${input.sessionId}:${kind}`,
    userId: input.userId, sessionId: input.sessionId, kind,
    dueAt: new Date(input.endedAt.getTime() + delay),
    expiresAt: new Date(input.endedAt.getTime() + expires),
  })).filter((job) => job.expiresAt > now);
}

export const isHealthReminder = (kind: ReminderKind) => kind !== "session_15m";
export function reminderAnswered(kind: ReminderKind, days: number[]) {
  return kind === "health_24h" ? days.includes(1) : kind === "health_48h" ? days.includes(2) || days.includes(3) : false;
}
export const retryDelay = (attempts: number) => Math.min(3600_000, 30_000 * 2 ** Math.min(attempts, 7));

export function reminderMessage(kind: ReminderKind, sessionId: string, hasForm: boolean) {
  const url = kind === "session_15m" || !hasForm ? `/session/fiche?session=${encodeURIComponent(sessionId)}` : `/moi?session=${encodeURIComponent(sessionId)}`;
  return { title: "Écume", body: kind === "session_15m" ? "De retour de l’eau ? Vos trois cartes vous attendent." : `Votre suivi de session à ${kind === "health_24h" ? 24 : 48} h vous attend. Une réponse suffit.`, url };
}
