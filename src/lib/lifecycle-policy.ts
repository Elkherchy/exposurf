export type AccessStatus = "requested" | "reviewing" | "waiting" | "paused" | "invited" | "active" | "suspended" | "rejected";
export const ACCESS_LABEL: Record<AccessStatus, string> = { requested: "Demande envoyée", reviewing: "En cours d’examen", waiting: "Réponse attendue", paused: "En pause", invited: "Accès validé", active: "Compte actif", suspended: "Accès coupé", rejected: "Demande refusée" };
export type Decision = "review" | "approve" | "reject" | "wait" | "pause" | "resume";
export function decisionStatus(status: AccessStatus, action: Decision): AccessStatus {
  const allowed: Record<Decision, AccessStatus[]> = { review: ["requested", "waiting"], approve: ["reviewing"], reject: ["reviewing", "waiting", "paused"], wait: ["reviewing"], pause: ["reviewing", "waiting"], resume: ["paused", "waiting"] };
  if (!allowed[action].includes(status)) throw new Error("Cette action n’est plus disponible. Actualisez le dossier.");
  return ({ review: "reviewing", approve: "invited", reject: "rejected", wait: "waiting", pause: "paused", resume: "requested" } as const)[action];
}
export function accessAllowed(staff: { status?: AccessStatus; departure?: { leaveAt: Date } }, now = new Date()) {
  return (!staff.status || staff.status === "active") && (!staff.departure || staff.departure.leaveAt > now);
}
export function departureDates(leaveAt: string, days: 30 | 90, reason: string, now = new Date()) {
  const date = new Date(leaveAt);
  if (!Number.isFinite(date.getTime()) || date < now) throw new Error("Choisissez une date de départ future.");
  if (days === 90 && reason.trim().length < 10) throw new Error("Expliquez la conservation longue (10 caractères minimum).");
  return { leaveAt: date, purgeAt: new Date(date.getTime() + days * 86400_000) };
}
