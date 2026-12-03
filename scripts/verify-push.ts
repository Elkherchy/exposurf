/** Test d'intégration sur des bases temporaires distinctes. Aucun push réel n'est envoyé. */
import assert from "node:assert/strict";
import { createECDH, randomBytes, randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import { MongoClient, type Db } from "mongodb";
import type { SessionDoc, UserDoc } from "../src/lib/domain";
import { cancelSessionReminders, completeSessionReminders, deviceId, dispatchReminders, reconcileUserReminders, saveFinishedDraft, type PushTransport } from "../src/lib/push";
import { pushStore } from "../src/lib/push-store";

const now = new Date();
const testUri = process.env.PUSH_TEST_MONGODB_URI;
if (!testUri || testUri === process.env.MONGODB_URI) throw new Error("PUSH_TEST_MONGODB_URI doit désigner un serveur de test jetable, distinct de la base de l’application. Le test ne lit jamais MONGODB_URI.");
const client = new MongoClient(testUri, { serverSelectionTimeoutMS: 5000 });
const profile = (): UserDoc => ({ _id: randomUUID(), pseudo: "QA temporaire", activity: "surf", consentHealth: true, consentResearch: true, consentAt: now, createdAt: now });
const draft = (hoursAgo = 16 / 60) => ({ clientId: randomUUID(), spotId: "qa-spot", startedAt: new Date(now.getTime() - (hoursAgo + 1) * 3600_000), endedAt: new Date(now.getTime() - hoursAgo * 3600_000), simulated: false });
function session(user: UserDoc, entry: ReturnType<typeof draft>): SessionDoc {
  return { _id: entry.clientId, userId: user._id, spotId: entry.spotId, activity: "surf", startedAt: entry.startedAt, endedAt: entry.endedAt, durationMin: 60, crowd: { swimmers: "0", riders: "1-5", fishingBoats: "0", leisureBoats: "0", sailBoats: "0" }, products: [], pollutions: [], swallowed: "none", conditions: { waveHeight: null, wavePeriod: null, seaTemperature: null, windSpeed: null, rain72h: null, uv: null }, risk: { score: 0, level: "low" }, exposure: 1, symptoms: [], createdAt: now };
}
async function device(db: Db, userId: string, name: string) {
  const store = await pushStore(db);
  const endpoint = `https://fcm.googleapis.com/wp/${name}`;
  const curve = createECDH("prime256v1"); curve.generateKeys();
  const doc = { _id: deviceId(endpoint), userId, endpoint, keys: { p256dh: curve.getPublicKey().toString("base64url"), auth: randomBytes(16).toString("base64url") }, createdAt: now, updatedAt: now };
  await store.devices.insertOne(doc);
  return doc;
}
async function scenario(name: string, test: (db: Db) => Promise<void>) {
  const db = client.db(`ecume_push_qa_${randomUUID().replaceAll("-", "")}`);
  try { await test(db); console.log(`OK · ${name}`); }
  finally { await db.dropDatabase(); }
}

async function main() {
  await client.connect();
  try {
    await scenario("15 min persistant, horaires stables et aucun doublon à la relance", async (db) => {
      const user = profile(), entry = draft();
      await db.collection<UserDoc>("users").insertOne(user);
      await saveFinishedDraft(user, entry, db);
      await saveFinishedDraft(user, { ...entry, endedAt: new Date(now.getTime() - 60_000) }, db);
      const store = await pushStore(db);
      assert.equal(await store.jobs.countDocuments({}), 3);
      assert.equal((await store.jobs.findOne({ kind: "session_15m" }))!.dueAt.getTime(), entry.endedAt.getTime() + 15 * 60_000);
      await device(db, user._id, "one");
      const payloads: string[] = [];
      const send: PushTransport = async (_device, payload) => { payloads.push(payload); };
      await dispatchReminders({ db, now, send });
      await dispatchReminders({ db, now, send });
      assert.equal(payloads.length, 1);
      assert.equal(JSON.parse(payloads[0]).url, `/session/fiche?session=${entry.clientId}`);
    });
    await scenario("deux workers concurrents envoient une seule notification", async (db) => {
      const user = profile(), entry = draft();
      await db.collection<UserDoc>("users").insertOne(user);
      await saveFinishedDraft(user, entry, db); await device(db, user._id, "concurrent");
      let sent = 0;
      const send: PushTransport = async () => { sent++; await setTimeout(30); };
      await Promise.all([dispatchReminders({ db, now, send }), dispatchReminders({ db, now, send })]);
      assert.equal(sent, 1);
    });
    await scenario("fiche remplie : 15 min annulé, suivi 24 h relié à la session", async (db) => {
      const user = profile(), entry = draft();
      await db.collection<UserDoc>("users").insertOne(user); await saveFinishedDraft(user, entry, db);
      const completed = session(user, entry);
      await db.collection<SessionDoc>("sessions").insertOne(completed);
      await completeSessionReminders(user, completed, db); await device(db, user._id, "health24");
      const payloads: string[] = [];
      const send: PushTransport = async (_device, payload) => { payloads.push(payload); };
      await dispatchReminders({ db, now, send }); assert.equal(payloads.length, 0);
      await dispatchReminders({ db, now: new Date(entry.endedAt.getTime() + 24 * 3600_000), send });
      assert.equal(payloads.length, 1);
      assert.equal(JSON.parse(payloads[0]).url, `/moi?session=${entry.clientId}`);
      assert.match(JSON.parse(payloads[0]).body, /24 h/);
    });
    await scenario("horaires corrigés dans la fiche : les échéances suivent les données enregistrées", async (db) => {
      const user = profile(), entry = draft();
      await db.collection<UserDoc>("users").insertOne(user); await saveFinishedDraft(user, entry, db);
      const corrected = session(user, { ...entry, endedAt: new Date(now.getTime() - 26 * 3600_000), startedAt: new Date(now.getTime() - 27 * 3600_000) });
      await db.collection<SessionDoc>("sessions").insertOne(corrected);
      await completeSessionReminders(user, corrected, db);
      const job = await (await pushStore(db)).jobs.findOne({ userId: user._id, kind: "health_24h" });
      assert.equal(job!.dueAt.getTime(), corrected.endedAt.getTime() + 24 * 3600_000);
      await device(db, user._id, "corrected");
      let sent = 0; await dispatchReminders({ db, now: new Date(Date.now() + 1000), send: async () => { sent++; } }); assert.equal(sent, 1);
    });
    await scenario("48 h : retrait puis réactivation du consentement, sans rappel anticipé", async (db) => {
      const user = profile(), entry = draft(49);
      await db.collection<UserDoc>("users").insertOne(user);
      const completed = session(user, entry); await db.collection<SessionDoc>("sessions").insertOne(completed);
      await completeSessionReminders(user, completed, db); await device(db, user._id, "health48");
      const futureEntry = draft(1), futureSession = session(user, futureEntry);
      await db.collection<SessionDoc>("sessions").insertOne(futureSession);
      await completeSessionReminders(user, futureSession, db);
      await db.collection<UserDoc>("users").updateOne({ _id: user._id }, { $set: { consentHealth: false } });
      await cancelSessionReminders(user._id, undefined, ["health_24h", "health_48h"], db, "consent_withdrawn");
      let sent = 0; const send: PushTransport = async () => { sent++; };
      await dispatchReminders({ db, now, send }); assert.equal(sent, 0);
      await db.collection<UserDoc>("users").updateOne({ _id: user._id }, { $set: { consentHealth: true } });
      await reconcileUserReminders(user, db);
      await dispatchReminders({ db, now: new Date(Date.now() + 1000), send }); assert.equal(sent, 1);
    });
    await scenario("une réponse santé existante supprime le rappel correspondant", async (db) => {
      const user = profile(), entry = draft(49);
      await db.collection<UserDoc>("users").insertOne(user);
      const completed = session(user, entry); completed.symptoms = [{ day: 2, types: [], sawDoctor: false, at: now }];
      await db.collection<SessionDoc>("sessions").insertOne(completed);
      await completeSessionReminders(user, completed, db); await device(db, user._id, "answered");
      let sent = 0; await dispatchReminders({ db, now, send: async () => { sent++; } }); assert.equal(sent, 0);
    });
    await scenario("échec temporaire : seul l’appareil non livré est retenté", async (db) => {
      const user = profile(), entry = draft();
      await db.collection<UserDoc>("users").insertOne(user); await saveFinishedDraft(user, entry, db);
      const first = await device(db, user._id, "first"), second = await device(db, user._id, "second");
      const calls: string[] = []; let fail = true;
      const send: PushTransport = async (target) => { calls.push(target._id); if (target._id === second._id && fail) throw Object.assign(new Error("temporaire"), { statusCode: 503 }); };
      await dispatchReminders({ db, now, send }); fail = false;
      await dispatchReminders({ db, now: new Date(now.getTime() + 120_000), send });
      assert.equal(calls.filter((id) => id === first._id).length, 1); assert.equal(calls.filter((id) => id === second._id).length, 2);
    });
    await scenario("abonnement expiré 410 retiré, les autres appareils restent livrés", async (db) => {
      const user = profile(), entry = draft();
      await db.collection<UserDoc>("users").insertOne(user); await saveFinishedDraft(user, entry, db);
      const gone = await device(db, user._id, "gone"); await device(db, user._id, "valid");
      const result = await dispatchReminders({ db, now, send: async (target) => { if (target._id === gone._id) throw Object.assign(new Error("expiré"), { statusCode: 410 }); } });
      assert.equal(result.sent, 1); assert.equal(await (await pushStore(db)).devices.countDocuments({}), 1); assert.equal(result.completed, 1);
    });
    await scenario("aucun envoi pour une démonstration ou un profil supprimé", async (db) => {
      const user = profile(), entry = draft();
      await db.collection<UserDoc>("users").insertOne(user); await saveFinishedDraft(user, { ...entry, simulated: true }, db);
      assert.equal(await (await pushStore(db)).jobs.countDocuments({}), 0);
      const real = draft(); await saveFinishedDraft(user, real, db); await device(db, user._id, "deleted");
      await db.collection<UserDoc>("users").deleteOne({ _id: user._id });
      let sent = 0; await dispatchReminders({ db, now, send: async () => { sent++; } }); assert.equal(sent, 0);
    });
    console.log("9 scénarios validés. Bases temporaires supprimées ; aucun fournisseur push contacté.");
  } finally { await client.close(); }
}

main().catch((error) => { if (error instanceof Error && error.name === "AssertionError") console.error(error.message); else console.error("Échec du test push. Vérifier le serveur MongoDB de test ; aucune information de connexion n’est affichée."); process.exitCode = 1; });
