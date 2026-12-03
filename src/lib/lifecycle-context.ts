import { AsyncLocalStorage } from "node:async_hooks";
import type { Db } from "mongodb";
import { getDb } from "./mongodb";
/** Only lifecycle operations use this context. Authentication always uses the real database/time. */
const context = new AsyncLocalStorage<{ db: Db; now: Date }>();
export const lifecycleDb = () => context.getStore()?.db ?? getDb();
export const lifecycleNow = () => new Date(context.getStore()?.now ?? Date.now());
export const lifecycleIsSandbox = () => Boolean(context.getStore());
export function inLifecycleSandbox<T>(db: Db, now: Date, work: () => Promise<T>): Promise<T> {
  return context.run({ db, now }, work);
}
