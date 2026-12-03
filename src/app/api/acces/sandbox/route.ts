import { getCurrentStaff } from "@/lib/auth";
import { AuthError, authFailure, authGuard, readAuthBody } from "@/lib/auth-guard";
import { getClient, getDb } from "@/lib/mongodb";
import { tokenDigest } from "@/lib/password";
import { inLifecycleSandbox } from "@/lib/lifecycle-context";
import { activateAccess, decideAccess, planDeparture, processLifecycleDue, requestAccess, trackRequest } from "@/lib/staff-lifecycle";
import type { Staff, StaffDoc } from "@/lib/staff";
import type { Db } from "mongodb";
const DAY = 86400000;
interface Control { _id: string; step: number; version: number; now: Date; staffId?: string; trackingToken?: string; invitationToken?: string; lastEvents?: StaffDoc["events"]; busyUntil?: Date }
const labels = ["Créer la demande de Lina", "Commencer l’examen", "Mettre en pause : kit manquant", "Kit reçu : reprendre l’examen", "Valider avec un autre acteur", "Activer le compte de Lina", "Planifier son départ"];
const admin: Staff = { _id: "demo-admin", name: "Noé · Administration", email: "noe@ecume-demo.invalid", role: "admin", status: "active", createdAt: new Date("2026-12-03T00:00:00Z") };
async function sandbox() {
  const me = await getCurrentStaff(); if (!me || me.role !== "admin") throw new AuthError(me ? 403 : 401, "La démonstration est réservée à l’administration.");
  const real = await getDb(); const name = `ecume_lifecycle_demo_${tokenDigest(`${real.databaseName}:${me._id}`).slice(0, 16)}`;
  if (name === real.databaseName || !/^ecume_lifecycle_demo_[a-f0-9]{16}$/.test(name)) throw new AuthError(503, "Isolation de la démonstration indisponible.");
  const db = (await getClient()).db(name);
  return { me, db };
}
async function snapshot(db: Db) {
  const control = await db.collection<Control>("demo_control").findOne({ _id: "state" });
  if (!control) return { initialized: false };
  return inLifecycleSandbox(db, control.now, async () => {
    const member = control.staffId ? await db.collection<StaffDoc>("staff").findOne({ _id: control.staffId }) : null;
    const notices = await db.collection("auth_notices").find().sort({ createdAt: 1 }).project({ to: 0, leaseUntil: 0 }).limit(40).toArray();
    const receipt = await db.collection("staff_purge_receipts").findOne({});
    const tracking = member && control.trackingToken ? await trackRequest(control.trackingToken).catch(() => null) : null;
    return { initialized: true, version: control.version, step: control.step, now: control.now, nextLabel: labels[control.step] ?? "Avancer jusqu’au prochain événement", done: Boolean(receipt), member: member ? { name: member.name, status: member.status, departure: member.departure, events: member.events, onboarding: member.onboarding } : null, events: member?.events ?? control.lastEvents ?? [], tracking, notices, receipt };
  });
}
export async function GET() { try { const { db } = await sandbox(); return Response.json(await snapshot(db), { headers: { "Cache-Control": "no-store" } }); } catch (e) { return authFailure(e); } }
export async function POST(request: Request) {
  try {
    const { me, db } = await sandbox(); await authGuard(request, "lifecycle-sandbox", me._id, 100);
    const body = await readAuthBody(request); const controls = db.collection<Control>("demo_control");
    if (body.action === "init" || body.action === "reset") {
      const lock = await controls.findOne({ _id: "state", busyUntil: { $gt: new Date() } });
      if (lock) throw new AuthError(409, "Une action de démonstration est en cours.");
      // Only this actor's derived sandbox database is ever reset. The real database is never used here.
      for (const name of ["staff", "staff_sessions", "staff_passkeys", "auth_challenges", "auth_notices", "staff_purge_receipts", "demo_control"]) await db.collection(name).deleteMany({});
      const now = new Date();
      const base = { passwordHash: "", passwordSalt: "", failedAttempts: 0, status: "active" as const, authVersion: 0, createdAt: now, role: "admin" as const };
      await db.collection<StaffDoc>("staff").insertMany([{ ...base, _id: admin._id, name: admin.name, email: admin.email, emailNormalized: admin.email }, { ...base, _id: "demo-manager", name: "Sofia · Responsable à Madrid", email: "sofia@ecume-demo.invalid", emailNormalized: "sofia@ecume-demo.invalid" }]);
      await controls.insertOne({ _id: "state", step: 0, version: 0, now });
      return Response.json(await snapshot(db));
    }
    if (!["next", "advance"].includes(body.action) || !Number.isInteger(body.version)) throw new AuthError(422, "Choisissez une action du scénario.");
    const control = await controls.findOneAndUpdate({ _id: "state", version: body.version, $or: [{ busyUntil: { $exists: false } }, { busyUntil: null as never }, { busyUntil: { $lt: new Date() } }] }, { $set: { busyUntil: new Date(Date.now() + 60000) } }, { returnDocument: "after" });
    if (!control) throw new AuthError(409, "Le scénario a changé. Actualisez-le.");
    try {
      await inLifecycleSandbox(db, control.now, async () => {
        const col = db.collection<StaffDoc>("staff"); let member = control.staffId ? await col.findOne({ _id: control.staffId }) : null;
        if (body.action === "advance" || control.step >= labels.length) {
          if (!member?.departure) throw new AuthError(422, "Planifiez d’abord le départ dans le scénario.");
          const departure = member.departure;
          const candidates = [departure.leaveAt, new Date(departure.purgeAt.getTime() - 7 * DAY), new Date(departure.purgeAt.getTime() - DAY), departure.purgeAt].filter((d) => d > control.now).sort((a, b) => a.getTime() - b.getTime());
          if (!candidates.length) throw new AuthError(409, "Le scénario est terminé.");
          control.now = candidates[0]; control.lastEvents = member.events;
          await inLifecycleSandbox(db, control.now, processLifecycleDue);
        } else {
          switch (control.step) {
            case 0: {
              const r = await requestAccess({ name: "Lina · Campagne Côte basque", email: "lina@ecume-demo.invalid", antenna: "Côte basque · scénario fictif", locale: "fr", timeZone: "Europe/Paris" });
              control.trackingToken = r.token; member = await col.findOne({ trackingDigest: tokenDigest(r.token) }); control.staffId = member!._id; break;
            }
            case 1: await decideAccess(member!._id, member!.lifecycleVersion!, "review", admin, "http://sandbox.invalid"); break;
            case 2: await decideAccess(member!._id, member!.lifecycleVersion!, "pause", admin, "http://sandbox.invalid", "Kit de prélèvement manquant. Demande de matériel à traiter.", new Date(control.now.getTime() + DAY).toISOString()); break;
            case 3:
              await decideAccess(member!._id, member!.lifecycleVersion!, "resume", admin, "http://sandbox.invalid", "Kit reçu par l’antenne.");
              await decideAccess(member!._id, member!.lifecycleVersion! + 1, "review", admin, "http://sandbox.invalid"); break;
            case 4: {
              const r = await decideAccess(member!._id, member!.lifecycleVersion!, "approve", admin, "http://sandbox.invalid", "Mission et prérequis vérifiés.", undefined, "demo-manager");
              if (!("invitationLink" in r) || !r.invitationLink) throw new Error("Lien d’invitation de simulation indisponible");
              control.invitationToken = new URL(r.invitationLink).hash.slice(1); break;
            }
            case 5:
              await activateAccess(control.invitationToken!, "les vagues du scénario restent isolées", true); delete control.invitationToken; break;
            case 6:
              await planDeparture(member!._id, admin, { leaveAt: new Date(control.now.getTime() + 2 * DAY).toISOString(), days: 30, reason: "Fin de la campagne fictive.", successorId: "demo-manager" }); break;
          }
          control.step++;
        }
        const updated = control.staffId ? await col.findOne({ _id: control.staffId }) : null;
        if (updated?.events) control.lastEvents = updated.events;
      });
      const { busyUntil: _lease, ...saved } = control;
      await controls.replaceOne({ _id: "state" }, { ...saved, version: control.version + 1 });
    } catch (e) { await controls.updateOne({ _id: "state" }, { $unset: { busyUntil: "" } }); throw e; }
    return Response.json(await snapshot(db), { headers: { "Cache-Control": "no-store" } });
  } catch (e) { return authFailure(e); }
}
