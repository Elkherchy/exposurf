import { lifecycleDb as getDb, lifecycleNow, lifecycleIsSandbox } from "./lifecycle-context";
import { AuthError } from "./auth-guard";

interface Notice {
  _id: string; staffId: string; to: string; subject: string; text: string;
  status: "local" | "pending" | "sent" | "failed"; createdAt: Date; expiresAt: Date;
  secret?: boolean; leaseUntil?: Date;
}
export const mailConfigured = () => !lifecycleIsSandbox() && Boolean(process.env.AUTH_RESEND_API_KEY && process.env.AUTH_MAIL_FROM);
export const manualInvitations = () => process.env.NODE_ENV !== "production" || process.env.AUTH_MANUAL_INVITES === "1" || lifecycleIsSandbox();
export function requireInvitationDelivery() {
  if (!manualInvitations() && !mailConfigured()) throw new AuthError(503, "L’envoi des invitations est momentanément indisponible.");
}
/** Secrets are used transiently for delivery and are never persisted in this mailbox. */
export async function notify(input: { key: string; staffId: string; to: string; subject: string; text: string; secret?: boolean }) {
  const col = (await getDb()).collection<Notice>("auth_notices");
  await col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  const now = lifecycleNow();
  await col.updateOne({ _id: input.key }, { $setOnInsert: {
    staffId: input.staffId, to: input.to, subject: input.subject,
    text: input.secret ? "Invitation personnelle. Le lien secret n’est pas conservé dans le journal." : input.text,
    secret: Boolean(input.secret), status: mailConfigured() ? "pending" : "local", createdAt: now,
    expiresAt: new Date(now.getTime() + 30 * 86400_000),
  } }, { upsert: true });
  if (!mailConfigured()) return "local" as const;
  const claim = await col.findOneAndUpdate({ _id: input.key, status: { $in: ["pending", "failed"] }, $or: [{ leaseUntil: { $exists: false } }, { leaseUntil: { $lt: now } }] }, { $set: { leaseUntil: new Date(now.getTime() + 60_000) } });
  if (!claim) return "sent" as const;
  try {
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${process.env.AUTH_RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": input.key },
      body: JSON.stringify({ from: process.env.AUTH_MAIL_FROM, to: [input.to], subject: input.subject, text: input.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!result.ok) throw new Error("MailProviderError");
    await col.updateOne({ _id: input.key }, { $set: { status: "sent" }, $unset: { leaseUntil: "" } });
    return "sent" as const;
  } catch {
    await col.updateOne({ _id: input.key }, { $set: { status: "failed" }, $unset: { leaseUntil: "" } });
    return "failed" as const;
  }
}
export async function listNotices(staffId?: string) {
  return (await getDb()).collection<Notice>("auth_notices").find(staffId ? { staffId } : {}).sort({ createdAt: -1 }).limit(40).project({ to: 0, leaseUntil: 0, secret: 0 }).toArray();
}
export async function retryNotices() {
  const pending = await (await getDb()).collection<Notice>("auth_notices").find({ status: { $in: ["pending", "failed"] }, secret: { $ne: true } }).limit(50).toArray();
  for (const n of pending) await notify({ key: n._id, staffId: n.staffId, to: n.to, subject: n.subject, text: n.text });
}
