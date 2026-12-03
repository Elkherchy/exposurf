import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { MongoClient, type Db } from "mongodb";
import { randomUUID } from "node:crypto";
let database: Db;
vi.mock("./mongodb", () => ({ getDb: async () => database }));
import { createStaff, createSession, staffFromToken, changePassword, verifyCredentials, type Staff, type StaffDoc } from "./staff";
import { activateAccess, decideAccess, planDeparture, processLifecycleDue, requestAccess, trackRequest } from "./staff-lifecycle";
import { tokenDigest } from "./password";
import { inLifecycleSandbox } from "./lifecycle-context";
import { rateLimit } from "./auth-guard";

// Explicit opt-in; all writes are confined to a fresh database owned by this suite.
describe.skipIf(process.env.AUTH_INTEGRATION !== "1")("auth : intégration MongoDB isolée", () => {
  const name = `ecume_auth_test_${randomUUID().replaceAll("-", "")}`;
  let client: MongoClient; let admin: Staff; let secondAdmin: Staff;
  const phrase = "les vagues protègent notre équipage";
  beforeAll(async () => {
    vi.stubEnv("AUTH_RESEND_API_KEY", ""); vi.stubEnv("AUTH_MAIL_FROM", "");
    const testUri = process.env.AUTH_TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017";
    if (testUri !== "mongodb://127.0.0.1:27017") throw new Error("Cette recette autorise uniquement MongoDB local sur 127.0.0.1:27017.");
    client = new MongoClient(testUri, { serverSelectionTimeoutMS: 5000 });
    await client.connect(); database = client.db(name);
    admin = await createStaff({ name: "Admin fictif", email: "admin@ecume-test.invalid", password: phrase, role: "admin" });
    secondAdmin = await createStaff({ name: "Autre admin fictif", email: "other@ecume-test.invalid", password: phrase, role: "admin" });
  }, 30000);
  afterAll(async () => { if (database && database.databaseName === name && name.startsWith("ecume_auth_test_")) { await database.dropDatabase(); await client.db(`${name}_sandbox`).dropDatabase(); } await client?.close(); vi.unstubAllEnvs(); });
  async function request(suffix: string, by?: string) {
    const r = await requestAccess({ name: `Membre ${suffix}`, email: `${suffix}@ecume-test.invalid`, antenna: "Antenne fictive", locale: "fr", timeZone: "Europe/Paris" }, by);
    const row = await database.collection<StaffDoc>("staff").findOne({ trackingDigest: tokenDigest(r.token) });
    return { token: r.token, row: row! };
  }
  it("stocke l’empreinte du suivi et ne publie ni mail ni identité du responsable", async () => {
    const { token, row } = await request("tracking");
    expect(row.trackingDigest).not.toBe(token); expect(row.passwordHash).toBe("");
    const tracking = await trackRequest(token);
    expect(tracking.status).toBe("requested"); expect(tracking).not.toHaveProperty("email"); expect(tracking).not.toHaveProperty("ownerId");
    await expect(trackRequest("a".repeat(43))).rejects.toMatchObject({ status: 404 });
  });
  it("refuse l’auto-validation et un acteur analyste", async () => {
    const { row } = await request("four-eyes", admin._id);
    await expect(decideAccess(row._id, 0, "approve", admin, "http://localhost:3000")).rejects.toMatchObject({ status: 403 });
    await expect(decideAccess(row._id, 0, "approve", { ...admin, _id: "analyst", role: "analyste" }, "http://localhost:3000")).rejects.toMatchObject({ status: 403 });
    await decideAccess(row._id, 0, "review", secondAdmin, "http://localhost:3000");
    await expect(decideAccess(row._id, 1, "approve", secondAdmin, "http://localhost:3000")).resolves.toMatchObject({ ok: true });
  });
  it("conserve la pause et exige une reprise explicite", async () => {
    const { row } = await request("pause");
    await decideAccess(row._id, 0, "review", admin, "http://localhost:3000");
    await decideAccess(row._id, 1, "pause", admin, "http://localhost:3000", "Kit en cours de commande", new Date(Date.now() + 86400000).toISOString());
    await expect(decideAccess(row._id, 2, "approve", admin, "http://localhost:3000")).rejects.toMatchObject({ status: 409 });
    await decideAccess(row._id, 2, "resume", admin, "http://localhost:3000");
  });
  it("n’enregistre qu’une seule décision concurrente et consomme l’invitation une fois", async () => {
    const { row } = await request("concurrency");
    await decideAccess(row._id, 0, "review", admin, "http://localhost:3000");
    const results = await Promise.allSettled([decideAccess(row._id, 1, "approve", admin, "http://localhost:3000"), decideAccess(row._id, 1, "approve", secondAdmin, "http://localhost:3000")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const current = await database.collection<StaffDoc>("staff").findOne({ _id: row._id });
    expect(current?.status).toBe("invited");
    // Reissuing is also tested: the previous invitation is replaced atomically.
    const invitation = await decideAccess(row._id, 2, "resend", admin, "http://localhost:3000");
    if (!("invitationLink" in invitation) || !invitation.invitationLink) throw new Error("Lien d’invitation attendu dans cet environnement de test");
    const token = new URL(invitation.invitationLink).hash.slice(1);
    const activation = await Promise.allSettled([activateAccess(token, phrase, true), activateAccess(token, phrase, true)]);
    expect(activation.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await verifyCredentials(row.email, phrase)).toMatchObject({ ok: true });
  }, 15000);
  it("active une invitation puis coupe les sessions dès la date de départ, sans cron", async () => {
    const { row } = await request("departure");
    await decideAccess(row._id, 0, "review", admin, "http://localhost:3000");
    const invitation = await decideAccess(row._id, 1, "approve", admin, "http://localhost:3000");
    if (!("invitationLink" in invitation) || !invitation.invitationLink) throw new Error("Lien d’invitation attendu dans cet environnement de test");
    const token = new URL(invitation.invitationLink).hash.slice(1);
    await activateAccess(token, phrase, true);
    await expect(activateAccess(token, phrase, true)).rejects.toMatchObject({ status: 400 });
    const session = await createSession(row._id);
    expect(await staffFromToken(session.token)).not.toBeNull();
    await planDeparture(row._id, admin, { leaveAt: new Date(Date.now() + 86400000).toISOString(), days: 30, reason: "Fin de mission fictive", successorId: admin._id });
    await database.collection<StaffDoc>("staff").updateOne({ _id: row._id }, { $set: { "departure.leaveAt": new Date(Date.now() - 1000) } });
    expect(await staffFromToken(session.token)).toBeNull();
    expect(await verifyCredentials(row.email, phrase)).toMatchObject({ ok: false });
    const first = await processLifecycleDue(); const second = await processLifecycleDue();
    expect(first.suspended).toBe(1); expect(second.suspended).toBe(0);
    await database.collection<StaffDoc>("staff").updateOne({ _id: row._id }, { $set: { "departure.purgeAt": new Date(Date.now() - 1000) } });
    expect((await processLifecycleDue()).purged).toBe(1);
    expect((await processLifecycleDue()).purged).toBe(0);
    expect(await database.collection("staff_purge_receipts").countDocuments()).toBe(1);
    expect(await database.collection("staff").findOne({ emailNormalized: row.emailNormalized })).toBeNull();
  }, 15000);
  it("révoque les anciennes versions après un changement de mot de passe", async () => {
    const s = await createSession(secondAdmin._id);
    await changePassword(secondAdmin._id, phrase, "une autre très longue phrase océanique", s.token);
    expect(await staffFromToken(s.token)).not.toBeNull();
    await expect(createSession(secondAdmin._id, undefined, "password", 0)).rejects.toThrow();
    await database.collection("staff_sessions").updateOne({ staffId: secondAdmin._id }, { $set: { lastSeenAt: new Date(Date.now() - 31 * 60000) } });
    expect(await staffFromToken(s.token)).toBeNull();
  }, 15000);
  it("fait tourner le même moteur dans une base et une horloge isolées", async () => {
    const isolated = client.db(`${name}_sandbox`); const now = new Date();
    await isolated.collection<StaffDoc>("staff").insertOne({ _id: admin._id, name: "Admin fictif isolé", email: admin.email, emailNormalized: admin.email, role: "admin", status: "active", passwordHash: "", passwordSalt: "", failedAttempts: 0, createdAt: now });
    const realSession = await createSession(admin._id);
    let id = ""; let token = "";
    await inLifecycleSandbox(isolated, now, async () => {
      const request = await requestAccess({ name: "Lina isolée", email: "lina-sandbox@ecume-test.invalid", antenna: "Fictive", locale: "fr", timeZone: "Europe/Paris" });
      const row = await isolated.collection<StaffDoc>("staff").findOne({ trackingDigest: tokenDigest(request.token) }); id = row!._id;
      await decideAccess(id, 0, "review", admin, "http://sandbox.invalid");
      const invite = await decideAccess(id, 1, "approve", admin, "http://sandbox.invalid"); token = new URL(invite.invitationLink!).hash.slice(1);
      await activateAccess(token, phrase, true);
      await planDeparture(id, admin, { leaveAt: new Date(now.getTime() + 86400000).toISOString(), days: 30, reason: "Fin de test isolé", successorId: admin._id });
    });
    await inLifecycleSandbox(isolated, new Date(now.getTime() + 24 * 86400000), processLifecycleDue);
    expect(await isolated.collection("auth_notices").countDocuments({ subject: /Fermeture définitive dans 7/ })).toBe(1);
    await inLifecycleSandbox(isolated, new Date(now.getTime() + 30 * 86400000), processLifecycleDue);
    expect(await isolated.collection("auth_notices").countDocuments({ subject: /Fermeture définitive dans 1 jour/ })).toBe(1);
    await inLifecycleSandbox(isolated, new Date(now.getTime() + 31 * 86400000), async () => {
      expect((await processLifecycleDue()).purged).toBe(1);
      // Auth reads real time and the real mocked database, even inside the lifecycle context.
      expect(await staffFromToken(realSession.token)).not.toBeNull();
    });
    expect(await isolated.collection("staff").findOne({ emailNormalized: "lina-sandbox@ecume-test.invalid" })).toBeNull();
    expect(await database.collection("staff").findOne({ emailNormalized: "lina-sandbox@ecume-test.invalid" })).toBeNull();
  }, 15000);
  it("ne laisse pas les comptes déjà suspendus affamer le lot suivant", async () => {
    const now = new Date();
    const documents: StaffDoc[] = Array.from({ length: 105 }, (_, i) => ({ _id: `batch-${i}`, name: "Compte fictif de lot", email: `batch-${i}@ecume-test.invalid`, emailNormalized: `batch-${i}@ecume-test.invalid`, role: "analyste", status: "active", passwordHash: "", passwordSalt: "", failedAttempts: 0, createdAt: now, departure: { leaveAt: new Date(now.getTime() - 1000), purgeAt: new Date(now.getTime() + 40 * 86400000), days: 90, reason: "Test de lots", successorId: admin._id, plannedBy: admin._id } }));
    await database.collection<StaffDoc>("staff").insertMany(documents);
    expect((await processLifecycleDue()).suspended).toBe(100);
    expect((await processLifecycleDue()).suspended).toBe(5);
    expect((await processLifecycleDue()).suspended).toBe(0);
  }, 30000);
  it("limite les essais de façon atomique", async () => {
    const r = await Promise.allSettled(Array.from({ length: 6 }, () => rateLimit("test", "unique", 3, 60)));
    expect(r.filter((v) => v.status === "fulfilled")).toHaveLength(3);
  });
});
