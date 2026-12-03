import { getCurrentUser } from "@/lib/auth";
import { fail, json } from "@/lib/api";
import { pushStore } from "@/lib/push-store";
import { reminderMessage } from "@/lib/push-policy";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail(401, "Créez d’abord votre profil");
  const { jobs } = await pushStore();
  const list = await jobs.find({ userId: user._id, expiresAt: { $gt: new Date() }, state: { $ne: "cancelled" } }).sort({ dueAt: 1 }).limit(50).toArray();
  return json({ reminders: list.map((job) => ({ sessionId: job.sessionId, kind: job.kind, dueAt: job.dueAt, state: job.state, title: reminderMessage(job.kind, job.sessionId, false).body })) }, { headers: { "Cache-Control": "no-store" } });
}
