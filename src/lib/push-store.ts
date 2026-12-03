import type { Db } from "mongodb";
import { getDb } from "./mongodb";
import type { ReminderKind } from "./push-policy";

export interface PushDevice {
  _id: string;
  userId: string;
  endpoint: string;
  expirationTime?: number | null;
  keys: { p256dh: string; auth: string };
  createdAt: Date;
  updatedAt: Date;
}
export interface SessionDraft {
  _id: string;
  userId: string;
  spotId: string;
  startedAt: Date;
  endedAt: Date;
  simulated: boolean;
  createdAt: Date;
  expiresAt: Date;
}
export interface PushJob {
  _id: string;
  userId: string;
  sessionId: string;
  kind: ReminderKind;
  dueAt: Date;
  expiresAt: Date;
  availableAt: Date;
  state: "pending" | "completed" | "cancelled";
  attempts: number;
  leaseUntil?: Date;
  leaseToken?: string;
  reason?: string;
  createdAt: Date;
  updatedAt: Date;
  purgeAt: Date;
}
export interface PushDelivery {
  _id: string;
  jobId: string;
  userId: string;
  deviceId: string;
  state: "pending" | "sending" | "sent" | "gone";
  leaseUntil?: Date;
  sentAt?: Date;
  errorCode?: number;
  purgeAt: Date;
}
export interface PushWorkerState { _id: string; checkedAt: Date; completed: number; failed: number; configured: boolean }

const indexes = new WeakMap<Db, Promise<unknown>>();
let runtimeDatabase: Promise<Db> | null = null;
/** Réutilise l'objet Db afin de ne pas réinitialiser les index à chaque requête ou passage. */
export function pushDatabase(): Promise<Db> {
  runtimeDatabase ??= getDb().catch((error) => { runtimeDatabase = null; throw error; });
  return runtimeDatabase;
}
export async function pushStore(database?: Db) {
  const db = database ?? await pushDatabase();
  const store = {
    devices: db.collection<PushDevice>("push_subscriptions"),
    drafts: db.collection<SessionDraft>("session_drafts"),
    jobs: db.collection<PushJob>("push_jobs"),
    deliveries: db.collection<PushDelivery>("push_deliveries"),
    worker: db.collection<PushWorkerState>("push_worker"),
  };
  if (!indexes.has(db)) {
    const ready = Promise.all([
      store.devices.createIndex({ userId: 1 }),
      store.drafts.createIndex({ userId: 1, endedAt: -1 }),
      store.drafts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      store.jobs.createIndex({ state: 1, availableAt: 1, leaseUntil: 1 }),
      store.jobs.createIndex({ userId: 1, sessionId: 1 }),
      store.jobs.createIndex({ purgeAt: 1 }, { expireAfterSeconds: 0 }),
      store.deliveries.createIndex({ jobId: 1 }),
      store.deliveries.createIndex({ userId: 1 }),
      store.deliveries.createIndex({ purgeAt: 1 }, { expireAfterSeconds: 0 }),
    ]).catch((error) => { indexes.delete(db); throw error; });
    indexes.set(db, ready);
  }
  await indexes.get(db);
  return store;
}
