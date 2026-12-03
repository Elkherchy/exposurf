import { createHash, randomUUID } from "node:crypto";
import type { Db, Filter } from "mongodb";
import * as webpush from "web-push";
import type { SessionDoc, UserDoc } from "./domain";
import { isHealthReminder, planReminders, reminderAnswered, reminderMessage, retryDelay, type ReminderKind } from "./push-policy";
import { pushDatabase as getDb, pushStore, type PushDevice, type PushJob, type SessionDraft } from "./push-store";

type SessionReference = Pick<SessionDoc, "_id" | "endedAt" | "demo" | "tracking"> & Partial<Pick<SessionDoc, "symptoms">>;
export const deviceId = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex");
export function vapidConfiguration() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject || !/^(mailto:[^\s@]+@[^\s@]+|https:\/\/[^\s]+)$/.test(subject)) return null;
  try {
    if (Buffer.from(publicKey, "base64url").length !== 65 || Buffer.from(privateKey, "base64url").length !== 32) return null;
    return { publicKey, privateKey, subject };
  } catch { return null; }
}

export async function scheduleSessionReminders(user: Pick<UserDoc, "_id" | "consentHealth">, session: SessionReference, needsForm: boolean, database?: Db, now = new Date()) {
  const { jobs } = await pushStore(database);
  const plan = planReminders({ userId: user._id, sessionId: session._id, endedAt: session.endedAt, consentHealth: user.consentHealth, simulated: Boolean(session.demo || session.tracking?.source === "watch_demo"), needsForm }, now).filter((job) => !reminderAnswered(job.kind, session.symptoms?.map((s) => s.day) ?? []));
  if (plan.length) await jobs.bulkWrite(plan.map((job) => ({ updateOne: { filter: { _id: job._id }, update: { $setOnInsert: { ...job, state: "pending" as const, availableAt: job.dueAt, attempts: 0, createdAt: now, updatedAt: now, purgeAt: new Date(job.expiresAt.getTime() + 30 * 86400_000) } }, upsert: true } })));
  if (user.consentHealth && plan.length) await jobs.updateMany({ _id: { $in: plan.filter((job) => isHealthReminder(job.kind)).map((job) => job._id) }, state: "cancelled", reason: "consent_withdrawn" }, { $set: { state: "pending", availableAt: now, updatedAt: now }, $unset: { leaseToken: "", leaseUntil: "", reason: "" } });
}

export async function cancelSessionReminders(userId: string, sessionId?: string, kinds?: ReminderKind[], database?: Db, reason = "dismissed") {
  const { jobs } = await pushStore(database);
  const query: Filter<PushJob> = { userId, state: "pending" };
  if (sessionId) query.sessionId = sessionId;
  if (kinds) query.kind = { $in: kinds };
  await jobs.updateMany(query, { $set: { state: "cancelled", reason, updatedAt: new Date() } });
}

/** Rejouable après une reconnexion ou une activation du suivi, sans doubler les échéances. */
export async function reconcileUserReminders(user: Pick<UserDoc, "_id" | "consentHealth">, database?: Db) {
  const db = database ?? await getDb();
  const store = await pushStore(db);
  const since = new Date(Date.now() - 7 * 86400_000);
  const [sessions, drafts] = await Promise.all([
    db.collection<SessionDoc>("sessions").find({ userId: user._id, endedAt: { $gte: since }, demo: { $ne: true } }).toArray(),
    store.drafts.find({ userId: user._id, endedAt: { $gte: since }, simulated: false }).toArray(),
  ]);
  for (const session of sessions) {
    await scheduleSessionReminders(user, session, false, db);
    await cancelSessionReminders(user._id, session._id, ["session_15m"], db);
    const answered = session.symptoms.map((s) => s.day);
    for (const kind of ["health_24h", "health_48h"] as const) if (reminderAnswered(kind, answered)) await cancelSessionReminders(user._id, session._id, [kind], db);
  }
  for (const draft of drafts) if (!sessions.some((s) => s._id === draft._id)) await scheduleSessionReminders(user, { ...draft, demo: draft.simulated }, true, db);
  if (!user.consentHealth) await cancelSessionReminders(user._id, undefined, ["health_24h", "health_48h"], db, "consent_withdrawn");
  await store.jobs.updateMany({ userId: user._id, state: "pending", availableAt: { $gt: new Date() }, dueAt: { $lte: new Date() } }, { $set: { availableAt: new Date() } });
}

export type PushTransport = (device: PushDevice, payload: string, ttl: number, topic: string) => Promise<void>;
const sendPush: PushTransport = async (device, payload, ttl, topic) => {
  const config = vapidConfiguration();
  if (!config) throw new Error("Web Push non configuré");
  await webpush.sendNotification({ endpoint: device.endpoint, keys: device.keys }, payload, { vapidDetails: config, TTL: ttl, topic, urgency: "normal", timeout: 10_000 });
};

/** Une file persistante et des reçus par appareil protègent les relances et les workers concurrents. */
export async function dispatchReminders(options: { db?: Db; now?: Date; send?: PushTransport; maxJobs?: number; maxRunMs?: number } = {}) {
  const db = options.db ?? await getDb();
  const store = await pushStore(db);
  const configured = Boolean(options.send || vapidConfiguration());
  const result = { configured, claimed: 0, completed: 0, failed: 0, cancelled: 0, sent: 0 };
  const clock = () => options.now ?? new Date();
  const started = Date.now();
  await store.jobs.updateMany({ state: "pending", expiresAt: { $lte: clock() } }, { $set: { state: "cancelled", reason: "expired", updatedAt: clock() } });
  if (configured) for (let i = 0; i < (options.maxJobs ?? 20) && Date.now() - started < (options.maxRunMs ?? 45_000); i++) {
    const now = clock();
    const token = randomUUID();
    const job = await store.jobs.findOneAndUpdate({ state: "pending", dueAt: { $lte: now }, availableAt: { $lte: now }, expiresAt: { $gt: now }, $or: [{ leaseUntil: { $exists: false } }, { leaseUntil: { $lte: now } }] }, { $set: { leaseToken: token, leaseUntil: new Date(now.getTime() + 180_000), updatedAt: now }, $inc: { attempts: 1 } }, { sort: { dueAt: 1 }, returnDocument: "after" });
    if (!job) break;
    result.claimed++;
    const finish = (state: PushJob["state"], reason: string, availableAt?: Date) => store.jobs.updateOne({ _id: job._id, leaseToken: token, state: "pending" }, { $set: { state, reason, updatedAt: clock(), ...(availableAt ? { availableAt } : {}) }, $unset: { leaseToken: "", leaseUntil: "" } });
    try {
      const [user, session, draft] = await Promise.all([
        db.collection<UserDoc>("users").findOne({ _id: job.userId }),
        db.collection<SessionDoc>("sessions").findOne({ _id: job.sessionId, userId: job.userId }),
        store.drafts.findOne({ _id: job.sessionId, userId: job.userId }),
      ]);
      const answered = session?.symptoms.map((s) => s.day) ?? [];
      const invalid = !user || (!session && !draft) || session?.demo || session?.tracking?.source === "watch_demo" || draft?.simulated ||
        (job.kind === "session_15m" && Boolean(session)) || (isHealthReminder(job.kind) && (!user.consentHealth || reminderAnswered(job.kind, answered)));
      if (invalid) { await finish("cancelled", "no_longer_due"); result.cancelled++; continue; }
      const devices = await store.devices.find({ userId: job.userId }).limit(5).toArray();
      if (!devices.length) { await finish("pending", "no_device", new Date(now.getTime() + 15 * 60_000)); continue; }
      let temporaryFailure = false;
      let anySent = false;
      const message = reminderMessage(job.kind, job.sessionId, Boolean(session));
      const payload = JSON.stringify({ ...message, tag: createHash("sha256").update(job._id).digest("hex").slice(0, 32) });
      await Promise.all(devices.map(async (device) => {
        const id = `${job._id}:${device._id}`;
        await store.deliveries.updateOne({ _id: id }, { $setOnInsert: { jobId: job._id, userId: job.userId, deviceId: device._id, state: "pending", purgeAt: job.purgeAt } }, { upsert: true });
        const delivery = await store.deliveries.findOneAndUpdate({ _id: id, state: { $in: ["pending", "sending"] }, $or: [{ leaseUntil: { $exists: false } }, { leaseUntil: { $lte: now } }] }, { $set: { state: "sending", leaseUntil: new Date(now.getTime() + 120_000) } }, { returnDocument: "after" });
        if (!delivery) {
          const existing = await store.deliveries.findOne({ _id: id });
          if (existing?.state === "sent") anySent = true;
          else if (existing?.state !== "gone") temporaryFailure = true;
          return;
        }
        try {
          await (options.send ?? sendPush)(device, payload, Math.max(1, Math.min(3600, Math.floor((job.expiresAt.getTime() - now.getTime()) / 1000))), createHash("sha256").update(job._id).digest("base64url").slice(0, 32));
          await store.deliveries.updateOne({ _id: id }, { $set: { state: "sent", sentAt: clock() }, $unset: { leaseUntil: "", errorCode: "" } });
          result.sent++; anySent = true;
        } catch (error) {
          const code = typeof error === "object" && error !== null && "statusCode" in error ? Number(error.statusCode) : 0;
          const gone = code === 404 || code === 410;
          if (gone) await store.devices.deleteOne({ _id: device._id, userId: job.userId });
          else temporaryFailure = true;
          await store.deliveries.updateOne({ _id: id }, { $set: { state: gone ? "gone" : "pending", errorCode: code }, $unset: { leaseUntil: "" } });
        }
      }));
      if (!temporaryFailure && anySent) { await finish("completed", "delivered"); result.completed++; }
      else { await finish("pending", temporaryFailure ? "retry" : "no_device", new Date(now.getTime() + retryDelay(job.attempts))); if (temporaryFailure) result.failed++; }
    } catch {
      await finish("pending", "worker_retry", new Date(now.getTime() + retryDelay(job.attempts)));
      result.failed++;
    }
  }
  await store.worker.updateOne({ _id: "dispatcher" }, { $set: { checkedAt: clock(), configured, completed: result.completed, failed: result.failed } }, { upsert: true });
  return result;
}

export async function pushStatus(userId: string, database?: Db) {
  const store = await pushStore(database);
  const [devices, pending, worker] = await Promise.all([store.devices.countDocuments({ userId }), store.jobs.countDocuments({ userId, state: "pending", expiresAt: { $gt: new Date() } }), store.worker.findOne({ _id: "dispatcher" })]);
  return { configured: Boolean(vapidConfiguration()), publicKey: vapidConfiguration()?.publicKey ?? null, devices, pending, worker: { lastSeenAt: worker?.checkedAt.toISOString() ?? null, active: Boolean(worker?.configured && Date.now() - worker.checkedAt.getTime() < 180_000) } };
}

export async function saveFinishedDraft(user: Pick<UserDoc, "_id" | "consentHealth">, input: { clientId: string; spotId: string; startedAt: Date; endedAt: Date; simulated: boolean }, database?: Db) {
  const db = database ?? await getDb();
  const store = await pushStore(db);
  const completed = await db.collection<SessionDoc>("sessions").findOne({ _id: input.clientId });
  if (completed) {
    if (completed.userId !== user._id) return false;
    await scheduleSessionReminders(user, completed, false, db);
    return true;
  }
  const existing = await store.drafts.findOne({ _id: input.clientId });
  if (existing && existing.userId !== user._id) return false;
  const draft: SessionDraft = { _id: input.clientId, userId: user._id, spotId: input.spotId, startedAt: input.startedAt, endedAt: input.endedAt, simulated: input.simulated, createdAt: new Date(), expiresAt: new Date(input.endedAt.getTime() + 7 * 86400_000) };
  // Un renvoi hors ligne conserve les horaires originaux et leurs échéances.
  await store.drafts.updateOne({ _id: draft._id, userId: user._id }, { $setOnInsert: draft }, { upsert: true });
  const saved = await store.drafts.findOne({ _id: draft._id, userId: user._id });
  if (saved) await scheduleSessionReminders(user, { ...saved, demo: saved.simulated }, true, db);
  return true;
}

export async function completeSessionReminders(user: Pick<UserDoc, "_id" | "consentHealth">, session: SessionReference, database?: Db) {
  const db = database ?? await getDb();
  const store = await pushStore(db);
  await scheduleSessionReminders(user, session, false, db);
  const now = new Date();
  const plan = planReminders({ userId: user._id, sessionId: session._id, endedAt: session.endedAt, consentHealth: user.consentHealth, simulated: Boolean(session.demo || session.tracking?.source === "watch_demo"), needsForm: false }, now).filter((job) => !reminderAnswered(job.kind, session.symptoms?.map((entry) => entry.day) ?? []));
  // Une correction manuelle des horaires dans la fiche doit aussi corriger les échéances.
  // Un rappel déjà livré n'est jamais remis dans la file lors d'un renvoi idempotent.
  for (const job of plan) await store.jobs.updateOne({ _id: job._id, dueAt: { $ne: job.dueAt }, $or: [{ state: "pending" }, { state: "cancelled", reason: "expired" }] }, { $set: { state: "pending", dueAt: job.dueAt, expiresAt: job.expiresAt, availableAt: job.dueAt > now ? job.dueAt : now, updatedAt: now, purgeAt: new Date(job.expiresAt.getTime() + 30 * 86400_000) }, $unset: { leaseUntil: "", leaseToken: "", reason: "" } });
  const cancelledKinds = (["health_24h", "health_48h"] as const).filter((kind) => !plan.some((job) => job.kind === kind));
  if (cancelledKinds.length) await cancelSessionReminders(user._id, session._id, cancelledKinds, db);
  await cancelSessionReminders(user._id, session._id, ["session_15m"], db);
  await store.drafts.deleteOne({ _id: session._id, userId: user._id });
}
