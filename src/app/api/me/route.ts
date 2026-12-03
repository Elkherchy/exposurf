import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { collections } from "@/lib/data";
import { profileInput, profilePatch, type UserDoc } from "@/lib/domain";
import { UID_COOKIE, getCurrentUserId, uidCookieOptions } from "@/lib/auth";
import { fail, invalid, json, readJson } from "@/lib/api";
import { cancelSessionReminders, reconcileUserReminders } from "@/lib/push";
import { pushStore } from "@/lib/push-store";

/** Créer son profil pseudonyme (US01). */
export async function POST(request: Request) {
  const parsed = profileInput.safeParse(await readJson(request));
  if (!parsed.success) return invalid(parsed.error);

  const now = new Date();
  const user: UserDoc = { _id: randomUUID(), ...parsed.data, consentAt: now, createdAt: now };
  const { users } = await collections();
  await users.insertOne(user);

  (await cookies()).set(UID_COOKIE, user._id, uidCookieOptions);
  return json({ pseudo: user.pseudo }, { status: 201 });
}

/** Modifier ses consentements ou son activité. */
export async function PATCH(request: Request) {
  const uid = await getCurrentUserId();
  if (!uid) return fail(401, "Créez d’abord votre profil");
  const parsed = profilePatch.safeParse(await readJson(request));
  if (!parsed.success) return invalid(parsed.error);

  const { users } = await collections();
  const result = await users.updateOne({ _id: uid }, { $set: { ...parsed.data, consentAt: new Date() } });
  if (result.matchedCount === 0) return fail(404, "Profil introuvable");
  if (parsed.data.consentHealth === false) await cancelSessionReminders(uid, undefined, ["health_24h", "health_48h"], undefined, "consent_withdrawn");
  if (parsed.data.consentHealth === true) await reconcileUserReminders({ _id: uid, consentHealth: true });
  return json({ ok: true });
}

/** Supprimer son compte et toutes ses données (US12, droit à l'effacement). */
export async function DELETE() {
  const uid = await getCurrentUserId();
  if (!uid) return fail(401, "Aucun profil sur cet appareil");

  const { users, sessions, reports } = await collections();
  const push = await pushStore();
  const [deletedSessions] = await Promise.all([
    sessions.deleteMany({ userId: uid }),
    reports.deleteMany({ userId: uid }),
    users.deleteOne({ _id: uid }),
    push.devices.deleteMany({ userId: uid }),
    push.jobs.deleteMany({ userId: uid }),
    push.deliveries.deleteMany({ userId: uid }),
    push.drafts.deleteMany({ userId: uid }),
  ]);

  (await cookies()).delete(UID_COOKIE);
  return json({ deletedSessions: deletedSessions.deletedCount });
}
