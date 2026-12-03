import { getDb } from "./mongodb";
import { tokenDigest } from "./password";
import { sameOriginMutation } from "./auth-policy";

export class AuthError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
interface Bucket { _id: string; count: number; expiresAt: Date }
let ready: Promise<unknown> | undefined;
/** Shared fixed-window limiter. Atomic increments work across server instances. */
export async function rateLimit(scope: string, key: string, max: number, minutes = 15) {
  const db = await getDb();
  const collection = db.collection<Bucket>("auth_rate_limits");
  ready ??= collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch((e) => { ready = undefined; throw e; });
  await ready;
  const window = Math.floor(Date.now() / (minutes * 60_000));
  const id = tokenDigest(`${scope}:${key}:${window}`);
  const row = await collection.findOneAndUpdate({ _id: id }, { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 2) * minutes * 60_000) } }, { upsert: true, returnDocument: "after" });
  if (!row || row.count > max) throw new AuthError(429, "Trop de tentatives. Patientez quelques minutes avant de réessayer.");
}
export async function authGuard(request: Request, scope: string, key = "global", max = 60) {
  if (!sameOriginMutation(request)) throw new AuthError(403, "Origine de la requête refusée.");
  await rateLimit(scope, key, max);
}
export function authFailure(error: unknown) {
  if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status, headers: { "Cache-Control": "no-store", ...(error.status === 429 ? { "Retry-After": "900" } : {}) } });
  // Never serialize provider, cryptographic, database or credential details.
  console.error("[ecume-auth] opération interrompue", error instanceof Error ? error.name : "UnknownError");
  if (process.env.NODE_ENV === "development" && error instanceof TypeError) console.error("[ecume-auth] emplacement", error.stack?.split("\n").slice(1, 5).join("\n"));
  return Response.json({ error: "Ce service est temporairement indisponible. Réessayez dans un instant." }, { status: 503, headers: { "Cache-Control": "no-store" } });
}

/** Bound unauthenticated JSON payloads before parsing attestation or form data. */
export async function readAuthBody(request: Request) {
  if (!request.body) return {};
  const reader = request.body.getReader(); const decoder = new TextDecoder();
  let size = 0; let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > 65536) { await reader.cancel(); throw new AuthError(413, "Le formulaire est trop volumineux."); }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    const value = JSON.parse(text);
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("InvalidBody");
    return value;
  } catch (e) { if (e instanceof AuthError) throw e; throw new AuthError(422, "Le formulaire est illisible. Réessayez."); }
}
