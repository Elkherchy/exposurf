import { randomUUID } from "node:crypto";
import type { Db } from "mongodb";
import { getDb } from "./mongodb";
import { accessAllowed, type AccessStatus } from "./lifecycle-policy";
import { hashPassword, newSessionToken, passwordProblem, tokenDigest, verifyPassword } from "./password";

/**
 * Comptes du personnel Surfrider et leurs sessions, en base MongoDB.
 * Aucune clé partagée : chaque personne a son compte, son rôle et ses sessions.
 */

export type StaffRole = "admin" | "analyste";
export const ROLE_LABEL: Record<StaffRole, string> = { admin: "Administrateur", analyste: "Analyste" };

export interface StaffDoc {
  _id: string;
  email: string;
  emailNormalized: string;
  name: string;
  role: StaffRole;
  passwordHash: string;
  passwordSalt: string;
  failedAttempts: number;
  lockedUntil?: Date;
  createdAt: Date;
  lastLoginAt?: Date;
  status?: AccessStatus; // absent = active for existing accounts
  authVersion?: number;
  lifecycleVersion?: number;
  antenna?: string;
  locale?: "fr" | "en";
  timeZone?: string;
  requestedBy?: string;
  ownerId?: string;
  managerId?: string;
  activationSummaryPending?: boolean;
  dueAt?: Date;
  note?: string;
  reviewAt?: Date;
  trackingDigest?: string;
  trackingExpiresAt?: Date;
  invitation?: { digest: string; expiresAt: Date };
  recovery?: { digest: string; expiresAt: Date };
  events?: { at: Date; type: string; actor: string; note?: string }[];
  onboarding?: string[];
  departure?: { leaveAt: Date; purgeAt: Date; days: 30 | 90; reason: string; successorId: string; plannedBy: string; j7?: boolean; j1?: boolean };
  purgeLeaseUntil?: Date;
}

export interface StaffSessionDoc {
  _id: string; // empreinte SHA-256 du jeton (le jeton lui-même n'est jamais stocké)
  staffId: string;
  createdAt: Date;
  expiresAt: Date;
  userAgent?: string;
  lastSeenAt?: Date;
  authVersion?: number;
  method?: "password" | "passkey";
}

/** Ce que l'application manipule : jamais le hachage ni le sel. */
export type Staff = Pick<StaffDoc, "_id" | "email" | "name" | "role" | "createdAt" | "lastLoginAt" | "status" | "antenna" | "dueAt" | "departure" | "onboarding" | "lifecycleVersion" | "authVersion">;

export const SESSION_HOURS = 12;
export const LOCKOUT = { maxFailures: 5, minutes: 15 };

const normalizeEmail = (email: string) => email.trim().toLowerCase();
const safe = (doc: StaffDoc): Staff => ({
  _id: doc._id,
  email: doc.email,
  name: doc.name,
  role: doc.role,
  createdAt: doc.createdAt,
  lastLoginAt: doc.lastLoginAt,
  status: doc.status ?? "active",
  antenna: doc.antenna,
  dueAt: doc.dueAt,
  departure: doc.departure,
  onboarding: doc.onboarding,
  lifecycleVersion: doc.lifecycleVersion ?? 0,
  authVersion: doc.authVersion ?? 0,
});

let indexesReady: Promise<void> | null = null;
function ensureIndexes(db: Db) {
  indexesReady ??= Promise.all([
    db.collection<StaffDoc>("staff").createIndex({ emailNormalized: 1 }, { unique: true }),
    db.collection<StaffSessionDoc>("staff_sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection<StaffSessionDoc>("staff_sessions").createIndex({ staffId: 1 }),
  ]).then(() => undefined);
  return indexesReady;
}

async function cols() {
  const db = await getDb();
  await ensureIndexes(db);
  return {
    staff: db.collection<StaffDoc>("staff"),
    sessions: db.collection<StaffSessionDoc>("staff_sessions"),
  };
}

export async function countStaff() {
  const { staff } = await cols();
  return staff.countDocuments({ role: "admin", $or: [{ status: "active" }, { status: { $exists: false } }] });
}

export class StaffError extends Error {
  constructor(
    public code: "invalid-password" | "email-taken" | "not-found" | "last-admin",
    message: string,
  ) {
    super(message);
  }
}

export async function createStaff(input: { email: string; name: string; role: StaffRole; password: string }): Promise<Staff> {
  const problem = passwordProblem(input.password);
  if (problem) throw new StaffError("invalid-password", problem);
  const { staff } = await cols();
  const { hash, salt } = await hashPassword(input.password);
  const doc: StaffDoc = {
    _id: `stf-${randomUUID()}`,
    email: input.email.trim(),
    emailNormalized: normalizeEmail(input.email),
    name: input.name.trim(),
    role: input.role,
    passwordHash: hash,
    passwordSalt: salt,
    failedAttempts: 0,
    status: "active",
    authVersion: 0,
    createdAt: new Date(),
  };
  try {
    await staff.insertOne(doc);
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && (error as { code: number }).code === 11000) {
      throw new StaffError("email-taken", "Un compte existe déjà avec cette adresse e-mail.");
    }
    throw error;
  }
  return safe(doc);
}

export type SignInResult =
  | { ok: true; staff: Staff }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "locked"; lockedUntil: Date };

/** Vérifie les identifiants ; 5 échecs verrouillent le compte 15 minutes. Réponse identique si l'e-mail est inconnu. */
export async function verifyCredentials(email: string, password: string): Promise<SignInResult> {
  const { staff } = await cols();
  const now = new Date();
  const doc = await staff.findOne({ emailNormalized: normalizeEmail(email) });
  if (!doc || !accessAllowed(doc, now)) {
    await hashPassword(password); // même durée de calcul qu'un compte existant
    return { ok: false, reason: "invalid" };
  }
  if (doc.lockedUntil && doc.lockedUntil > now) return { ok: false, reason: "locked", lockedUntil: doc.lockedUntil };

  if (!(await verifyPassword(password, doc.passwordHash, doc.passwordSalt))) {
    const failed = await staff.findOneAndUpdate({ _id: doc._id }, { $inc: { failedAttempts: 1 } }, { returnDocument: "after" });
    const failures = failed?.failedAttempts ?? LOCKOUT.maxFailures;
    const lock = failures >= LOCKOUT.maxFailures;
    const lockedUntil = new Date(now.getTime() + LOCKOUT.minutes * 60_000);
    if (lock) await staff.updateOne({ _id: doc._id }, { $set: { lockedUntil } });
    return lock ? { ok: false, reason: "locked", lockedUntil } : { ok: false, reason: "invalid" };
  }

  if (!doc.passwordHash.startsWith("scrypt-v2$")) {
    const upgraded = await hashPassword(password);
    await staff.updateOne({ _id: doc._id, passwordHash: doc.passwordHash }, { $set: { passwordHash: upgraded.hash, passwordSalt: upgraded.salt } });
  }
  await staff.updateOne({ _id: doc._id }, { $set: { failedAttempts: 0, lastLoginAt: now }, $unset: { lockedUntil: "" } });
  return { ok: true, staff: safe({ ...doc, lastLoginAt: now }) };
}

export async function createSession(staffId: string, userAgent?: string, method: "password" | "passkey" = "password", expectedAuthVersion?: number): Promise<{ token: string; expiresAt: Date }> {
  const { staff, sessions } = await cols();
  const owner = await staff.findOne({ _id: staffId });
  if (!owner || !accessAllowed(owner) || (expectedAuthVersion !== undefined && (owner.authVersion ?? 0) !== expectedAuthVersion)) throw new Error("Accès désactivé");
  const token = newSessionToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_HOURS * 3600_000);
  await sessions.insertOne({ _id: tokenDigest(token), staffId, createdAt: now, lastSeenAt: now, authVersion: owner.authVersion ?? 0, method, expiresAt, userAgent: userAgent?.slice(0, 200) });
  return { token, expiresAt };
}

export async function staffFromToken(token: string | undefined): Promise<Staff | null> {
  if (!token || token.length > 100) return null;
  const { staff, sessions } = await cols();
  const session = await sessions.findOne({ _id: tokenDigest(token), expiresAt: { $gt: new Date() } });
  if (!session) return null;
  const doc = await staff.findOne({ _id: session.staffId });
  if (!doc || !accessAllowed(doc) || (session.authVersion ?? 0) !== (doc.authVersion ?? 0)) return null;
  const lastSeen = session.lastSeenAt ?? session.createdAt;
  if (Date.now() - lastSeen.getTime() > 30 * 60_000) return null;
  if (Date.now() - lastSeen.getTime() > 60_000) await sessions.updateOne({ _id: session._id }, { $set: { lastSeenAt: new Date() } });
  return safe(doc);
}

export async function deleteSession(token: string | undefined) {
  if (!token) return;
  const { sessions } = await cols();
  await sessions.deleteOne({ _id: tokenDigest(token) });
}

export async function listStaff(): Promise<Staff[]> {
  const { staff } = await cols();
  const docs = await staff.find().sort({ createdAt: 1 }).toArray();
  return docs.map(safe);
}

/** Supprime un compte et ferme toutes ses sessions. Refuse de supprimer le dernier administrateur. */
export async function deleteStaff(id: string) {
  const { staff, sessions } = await cols();
  const doc = await staff.findOne({ _id: id });
  if (!doc) throw new StaffError("not-found", "Compte introuvable.");
  if (doc.role === "admin" && (await staff.countDocuments({ role: "admin" })) <= 1) {
    throw new StaffError("last-admin", "Impossible de supprimer le dernier administrateur.");
  }
  await Promise.all([staff.deleteOne({ _id: id }), sessions.deleteMany({ staffId: id })]);
}

/** Change le mot de passe et ferme les autres sessions du compte. */
export async function changePassword(id: string, current: string, next: string, keepToken?: string) {
  const { staff, sessions } = await cols();
  const doc = await staff.findOne({ _id: id });
  if (!doc) throw new StaffError("not-found", "Compte introuvable.");
  if (!(await verifyPassword(current, doc.passwordHash, doc.passwordSalt))) {
    throw new StaffError("invalid-password", "Mot de passe actuel incorrect.");
  }
  const problem = passwordProblem(next);
  if (problem) throw new StaffError("invalid-password", problem);
  const { hash, salt } = await hashPassword(next);
  const changed = await staff.findOneAndUpdate({ _id: id, passwordHash: doc.passwordHash }, { $set: { passwordHash: hash, passwordSalt: salt }, $inc: { authVersion: 1 } }, { returnDocument: "after" });
  if (!changed) throw new StaffError("invalid-password", "Le compte a changé. Reconnectez-vous.");
  if (keepToken) await sessions.updateOne({ _id: tokenDigest(keepToken), staffId: id }, { $set: { authVersion: changed.authVersion } });
  await sessions.deleteMany({ staffId: id, ...(keepToken ? { _id: { $ne: tokenDigest(keepToken) } } : {}) });
}
