import { randomUUID } from "node:crypto";
import { lifecycleDb as getDb, lifecycleNow } from "./lifecycle-context";
import type { Staff, StaffDoc } from "./staff";
import { hashPassword, newSessionToken, passwordProblem, tokenDigest } from "./password";
import { AuthError } from "./auth-guard";
import { manualInvitations, notify, requireInvitationDelivery, retryNotices } from "./auth-mail";
import { accessAllowed, decisionStatus, departureDates, type Decision } from "./lifecycle-policy";

const DAY = 86400_000;
const assertAdmin = (actor: Staff) => { if (actor.role !== "admin") throw new AuthError(403, "Accès réservé à l’administration."); };
const staffCollection = async () => (await getDb()).collection<StaffDoc>("staff");
const event = (type: string, actor: string, note?: string) => ({ at: lifecycleNow(), type, actor, ...(note ? { note } : {}) });
export type AccessRequest = { name: string; email: string; antenna: string; locale: "fr" | "en"; timeZone: string };

export async function requestAccess(input: AccessRequest, requestedBy?: string) {
  const staff = await staffCollection();
  await staff.createIndex({ emailNormalized: 1 }, { unique: true });
  await staff.createIndex({ trackingDigest: 1 }, { unique: true, sparse: true });
  await staff.createIndex({ status: 1, dueAt: 1 });
  const admin = await staff.findOne({ role: "admin", $or: [{ status: "active" }, { status: { $exists: false } }] });
  if (!admin || !accessAllowed(admin)) throw new AuthError(503, "L’équipe prépare son espace. Réessayez plus tard.");
  const token = newSessionToken();
  const now = lifecycleNow();
  const doc: StaffDoc = {
    _id: `stf-${randomUUID()}`, ...input, emailNormalized: input.email.trim().toLowerCase(), role: "analyste",
    passwordHash: "", passwordSalt: "", failedAttempts: 0, status: "requested", authVersion: 0, lifecycleVersion: 0,
    requestedBy: requestedBy ?? "self", ownerId: admin._id, dueAt: new Date(now.getTime() + 2 * DAY),
    trackingDigest: tokenDigest(token), trackingExpiresAt: new Date(now.getTime() + 30 * DAY),
    events: [event("Demande envoyée", requestedBy ?? "self")], createdAt: now,
  };
  try { await staff.insertOne(doc); } catch (e) {
    if (typeof e === "object" && e && "code" in e && e.code === 11000) {
      // Same response shape, but a random token does not grant access to the existing dossier.
      return { token, duplicate: true };
    }
    throw e;
  }
  await notify({ key: `${doc._id}:request`, staffId: admin._id, to: admin.email, subject: "Écume · Une demande attend votre décision", text: `${input.name} souhaite rejoindre ${input.antenna}. Consultez Équipage dans votre espace. Réponse attendue sous 48 h.` });
  return { token, duplicate: false };
}

export async function trackRequest(token: string) {
  const doc = await (await staffCollection()).findOne({ trackingDigest: tokenDigest(token), trackingExpiresAt: { $gt: lifecycleNow() } });
  if (!doc) throw new AuthError(404, "Ce lien de suivi est invalide ou a expiré.");
  return { status: doc.status, version: doc.lifecycleVersion ?? 0, antenna: doc.antenna, dueAt: doc.dueAt, reviewAt: doc.reviewAt, note: doc.note,
    nextAction: doc.status === "waiting" ? "Répondez à l’équipe depuis ce suivi." : doc.status === "invited" ? "Ouvrez votre invitation personnelle pour activer votre compte." : doc.status === "active" ? "Votre espace est prêt. Vous pouvez vous connecter." : "L’équipe Écume s’occupe de la prochaine étape.",
    events: (doc.events ?? []).map(({ at, type, note }) => ({ at, type, note })),
  };
}
export async function replyToRequest(token: string, note: string) {
  const row = await (await staffCollection()).findOneAndUpdate({ trackingDigest: tokenDigest(token), trackingExpiresAt: { $gt: lifecycleNow() }, status: "waiting" }, {
    $set: { status: "requested", note: "Votre réponse a été transmise à l’équipe.", dueAt: new Date(lifecycleNow().getTime() + 2 * DAY) },
    $inc: { lifecycleVersion: 1 }, $push: { events: { $each: [event("Réponse reçue", "self", note)], $slice: -60 } },
  });
  if (!row) throw new AuthError(409, "Le dossier n’attend plus de réponse. Actualisez le suivi.");
}
export async function listRequests() {
  return (await staffCollection()).find({ status: { $in: ["requested", "reviewing", "waiting", "paused", "invited", "rejected"] } }).sort({ dueAt: 1 }).limit(100).project({ passwordHash: 0, passwordSalt: 0, invitation: 0, recovery: 0, trackingDigest: 0, trackingExpiresAt: 0, authVersion: 0 }).toArray();
}

export async function decideAccess(id: string, version: number, action: Decision | "resend", actor: Staff, origin: string, note = "", reviewAt?: string, managerId?: string): Promise<{ ok: boolean; delivery?: "sent" | "failed" | "local"; invitationLink?: string }> {
  assertAdmin(actor);
  const col = await staffCollection();
  const row = await col.findOne({ _id: id });
  if (!row) throw new AuthError(404, "Dossier introuvable.");
  if (row.requestedBy === actor._id || row.emailNormalized === actor.email.trim().toLowerCase()) throw new AuthError(403, "Une autre personne doit valider cette demande.");
  let status;
  try { status = action === "resend" && row.status === "invited" ? "invited" : decisionStatus(row.status ?? "active", action as Decision); }
  catch (e) { throw new AuthError(409, (e as Error).message); }
  if (["reject", "wait", "pause"].includes(action) && note.trim().length < 5) throw new AuthError(422, "Indiquez un motif clair (5 caractères minimum).");
  const review = reviewAt ? new Date(reviewAt) : undefined;
  if (action === "pause" && (!review || !Number.isFinite(review.getTime()) || review <= lifecycleNow() || review.getTime() > lifecycleNow().getTime() + 30 * DAY)) throw new AuthError(422, "Précisez une date de réexamen dans les 30 prochains jours.");
  const manager = managerId ? await col.findOne({ _id: managerId }) : undefined;
  if (managerId && (!manager || manager._id === id || !accessAllowed(manager))) throw new AuthError(422, "Choisissez un responsable actif.");
  const inviting = action === "approve" || action === "resend";
  if (inviting) requireInvitationDelivery();
  const token = inviting ? newSessionToken() : undefined;
  const now = lifecycleNow();
  const expiresAt = new Date(now.getTime() + 3 * DAY);
  const labels = { review: "Examen commencé", approve: "Accès validé", reject: "Demande refusée", wait: "Information demandée", pause: "Demande en pause", resume: "Instruction reprise", resend: "Invitation renouvelée" };
  const changed = await col.findOneAndUpdate({ _id: id, lifecycleVersion: version, status: row.status }, {
    $set: { status, ownerId: actor._id, ...(inviting ? { managerId: managerId ?? row.managerId ?? actor._id } : {}), note: note.trim(), trackingExpiresAt: new Date(now.getTime() + 30 * DAY), dueAt: action === "pause" ? review! : new Date(now.getTime() + (action === "reject" ? 30 : inviting ? 3 : 2) * DAY), ...(action === "pause" ? { reviewAt: review } : {}), ...(token ? { invitation: { digest: tokenDigest(token), expiresAt } } : {}) },
    $inc: { lifecycleVersion: 1 }, $push: { events: { $each: [event(labels[action], actor._id, note.trim())], $slice: -60 } },
  }, { returnDocument: "after" });
  if (!changed) throw new AuthError(409, "Un autre acteur a modifié ce dossier. Actualisez-le avant de décider.");
  if (!token) return { ok: true };
  const link = `${origin}/activer#${token}`;
  const delivery = await notify({ key: `${id}:invite:${version + 1}`, staffId: id, to: row.email, subject: "Votre invitation personnelle Écume", secret: true,
    text: `Bonjour ${row.name},\nVotre accès analyste pour ${row.antenna ?? "votre antenne"} est validé. Activez-le avant le ${expiresAt.toISOString()} :\n${link}\nChoisissez votre phrase secrète puis découvrez votre espace. Seul ce message contient votre lien personnel. Contact : votre équipe Écume.`,
  });
  await notify({ key: `${id}:approved:${version + 1}`, staffId: actor._id, to: actor.email, subject: "Écume · Accès validé", text: `${row.name} · ${row.email} · Analyste · ${row.antenna ?? "Écume"}. Invitation valable 72 h. Prochaine étape : activation et prise en main. Aucun mot de passe n’a été communiqué.` });
  if (row.requestedBy && row.requestedBy !== "self" && row.requestedBy !== actor._id) {
    const requester = await col.findOne({ _id: row.requestedBy });
    if (requester && accessAllowed(requester)) await notify({ key: `${id}:requester:${version + 1}`, staffId: requester._id, to: requester.email, subject: "Écume · Votre demande a été validée", text: `${row.name} dispose d’une invitation analyste pour ${row.antenna ?? "son antenne"}. Prochaine étape : activation par le membre.` });
  }
  return { ok: true, delivery, ...(manualInvitations() ? { invitationLink: link } : {}) };
}

export async function activateAccess(token: string, password: string, charter: boolean) {
  const problem = passwordProblem(password);
  if (problem || !charter) throw new AuthError(422, problem ?? "Lisez et acceptez la charte de confidentialité.");
  const { hash, salt } = await hashPassword(password);
  const now = lifecycleNow();
  const doc = await (await staffCollection()).findOneAndUpdate({ status: "invited", "invitation.digest": tokenDigest(token), "invitation.expiresAt": { $gt: now } }, {
    $set: { status: "active", passwordHash: hash, passwordSalt: salt, activationSummaryPending: true, onboarding: ["charter", "password"], dueAt: new Date(now.getTime() + 7 * DAY) },
    $unset: { invitation: "", reviewAt: "" }, $inc: { lifecycleVersion: 1, authVersion: 1 },
    $push: { events: { $each: [event("Compte activé", "self")], $slice: -60 } },
  }, { returnDocument: "after" });
  if (!doc) throw new AuthError(400, "Cette invitation est invalide, expirée ou déjà utilisée.");
  try { await activationSummary(doc); } catch { /* The persisted flag is retried by the scheduler. */ }
  return doc._id;
}

export async function planDeparture(id: string, actor: Staff, input: { leaveAt: string; days: 30 | 90; reason: string; successorId: string }) {
  assertAdmin(actor);
  const col = await staffCollection();
  const target = await col.findOne({ _id: id });
  if (!target || !accessAllowed(target) || target.role === "admin") throw new AuthError(422, "Choisissez un compte analyste actif. Le départ d’un administrateur nécessite un transfert de responsabilité distinct.");
  const successor = await col.findOne({ _id: input.successorId });
  if (!successor || successor._id === id || successor.role !== "admin" || !accessAllowed(successor)) throw new AuthError(422, "Choisissez un administrateur actif pour reprendre les missions.");
  let dates;
  try { dates = departureDates(input.leaveAt, input.days, input.reason, lifecycleNow()); } catch (e) { throw new AuthError(422, (e as Error).message); }
  const updated = await col.updateOne({ _id: id, departure: { $exists: false }, $or: [{ status: "active" }, { status: { $exists: false } }] }, {
    $set: { departure: { ...dates, days: input.days, reason: input.reason.trim(), successorId: successor._id, plannedBy: actor._id } },
    $inc: { lifecycleVersion: 1 }, $push: { events: { $each: [event("Départ planifié", actor._id)], $slice: -60 } },
  });
  if (!updated.modifiedCount) throw new AuthError(409, "Un départ est déjà planifié ou le compte a changé.");
  await notify({ key: `${id}:departure:${dates.leaveAt.getTime()}`, staffId: id, to: target.email, subject: "Écume · Votre départ est planifié", text: `Accès coupé le ${dates.leaveAt.toISOString()}. Effacement opérationnel prévu le ${dates.purgeAt.toISOString()}. Vos missions seront reprises par votre équipe. Contactez-la pour toute demande concernant vos données.` });
  return dates;
}
export async function cancelDeparture(id: string, actor: Staff) {
  assertAdmin(actor);
  const result = await (await staffCollection()).updateOne({ _id: id, "departure.leaveAt": { $gt: lifecycleNow() }, status: { $ne: "suspended" } }, { $unset: { departure: "" }, $inc: { lifecycleVersion: 1 }, $push: { events: { $each: [event("Départ annulé", actor._id)], $slice: -60 } } });
  if (!result.modifiedCount) throw new AuthError(409, "Le départ a déjà commencé ou n’est pas planifié.");
}
export async function suspendAccess(id: string, actor: Staff) {
  assertAdmin(actor);
  const col = await staffCollection();
  const target = await col.findOne({ _id: id, role: "analyste", status: { $nin: ["suspended", "rejected"] } });
  if (!target) throw new AuthError(422, "Ce compte ne peut pas être suspendu par cette action.");
  const now = lifecycleNow();
  await col.updateOne({ _id: id }, { $set: { status: "suspended", departure: target.departure ?? { leaveAt: now, purgeAt: new Date(now.getTime() + 30 * DAY), days: 30, reason: "Révocation immédiate", successorId: actor._id, plannedBy: actor._id } }, $unset: { invitation: "", recovery: "" }, $inc: { authVersion: 1, lifecycleVersion: 1 }, $push: { events: { $each: [event("Accès coupé immédiatement", actor._id)], $slice: -60 } } });
  await (await getDb()).collection("staff_sessions").deleteMany({ staffId: id });
}

/** Real time only. The demonstration clock never calls this function with an offset. */
export async function processLifecycleDue() {
  const db = await getDb(); const col = db.collection<StaffDoc>("staff"); const now = lifecycleNow();
  await col.createIndex({ "departure.leaveAt": 1, "departure.purgeAt": 1, status: 1 });
  // Completed reminders do not occupy the next batch; newly due accounts cannot be starved.
  const due = await col.find({ role: "analyste", "departure.leaveAt": { $lte: now }, $or: [
    { status: { $ne: "suspended" } },
    { "departure.purgeAt": { $lte: now } },
    { "departure.purgeAt": { $gt: now, $lte: new Date(now.getTime() + 7 * DAY) }, "departure.j7": { $ne: true } },
    { "departure.purgeAt": { $gt: now, $lte: new Date(now.getTime() + DAY) }, "departure.j1": { $ne: true } },
  ] }).sort({ "departure.purgeAt": 1 }).limit(100).toArray();
  let suspended = 0, purged = 0;
  for (const row of due) {
    const d = row.departure!;
    const cut = await col.updateOne({ _id: row._id, status: { $ne: "suspended" } }, { $set: { status: "suspended" }, $inc: { authVersion: 1, lifecycleVersion: 1 }, $push: { events: { $each: [event("Accès coupé à la date prévue", "system")], $slice: -60 } } });
    suspended += cut.modifiedCount;
    await db.collection("staff_sessions").deleteMany({ staffId: row._id });
    await col.updateMany({ ownerId: row._id }, { $set: { ownerId: d.successorId } });
    const successor = await col.findOne({ _id: d.successorId });
    if (successor && d.purgeAt > now) {
      for (const days of [7, 1]) if (d.purgeAt.getTime() - now.getTime() <= days * DAY && !(days === 7 ? d.j7 : d.j1)) {
        for (const recipient of [successor, ...(d.plannedBy !== successor._id ? [await col.findOne({ _id: d.plannedBy })] : [])]) {
          if (recipient && accessAllowed(recipient)) await notify({ key: `${row._id}:purge-${days}:${recipient._id}`, staffId: recipient._id, to: recipient.email, subject: `Écume · Fermeture définitive dans ${days} jour${days > 1 ? "s" : ""}`, text: `Le dossier de ${row.name} sera purgé au plus tard lors du prochain traitement après ${d.purgeAt.toISOString()}. Vérifiez la reprise des missions. Le rappel ne prolonge pas les accès.` });
        }
        await col.updateOne({ _id: row._id }, { $set: { [days === 7 ? "departure.j7" : "departure.j1"]: true } });
      }
    }
    if (d.purgeAt > now) continue;
    const lease = await col.findOneAndUpdate({ _id: row._id, $or: [{ purgeLeaseUntil: { $exists: false } }, { purgeLeaseUntil: { $lt: now } }] }, { $set: { purgeLeaseUntil: new Date(now.getTime() + 60_000) } });
    if (!lease) continue;
    const keys = await db.collection("staff_passkeys").deleteMany({ staffId: row._id });
    const notices = await db.collection<{ _id: string; staffId: string }>("auth_notices").deleteMany({ $or: [{ staffId: row._id }, { _id: { $regex: `^${row._id}:` } }] });
    await db.collection("auth_challenges").deleteMany({ staffId: row._id });
    const receipts = db.collection<{ _id: string }>("staff_purge_receipts");
    await receipts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await receipts.updateOne({ _id: row._id }, { $setOnInsert: { at: now, expiresAt: new Date(now.getTime() + 90 * DAY), passkeysRemoved: keys.deletedCount, noticesRemoved: notices.deletedCount, scope: "Base opérationnelle Écume : compte, sessions, clés, défis et notifications propres au membre. Sauvegardes et prestataires hors périmètre de ce rapport." } }, { upsert: true });
    await col.deleteOne({ _id: row._id, status: "suspended" }); purged++;
  }
  await col.deleteMany({ status: "rejected", dueAt: { $lte: now } });
  await col.deleteMany({ status: { $in: ["requested", "reviewing", "waiting", "paused", "invited"] }, trackingExpiresAt: { $lte: now } });
  const paused = await col.find({ status: "paused", reviewAt: { $lte: now } }).limit(50).toArray();
  for (const row of paused) {
    const owner = await col.findOne({ _id: row.ownerId });
    if (owner && accessAllowed(owner)) await notify({ key: `${row._id}:review:${row.reviewAt!.getTime()}`, staffId: owner._id, to: owner.email, subject: "Écume · Une pause doit être réexaminée", text: `Le prérequis de ${row.name} doit être vérifié. Le dossier reste en pause jusqu’à votre décision.` });
  }
  const summaries = await col.find({ status: "active", activationSummaryPending: true }).limit(50).toArray();
  for (const member of summaries) await activationSummary(member);
  await retryNotices();
  return { suspended, purged, processedAt: now };
}

async function activationSummary(doc: StaffDoc) {
  const col = await staffCollection();
  const recipients = new Set([doc._id, doc.managerId, doc.ownerId, doc.requestedBy].filter((id): id is string => Boolean(id && id !== "self")));
  for (const id of recipients) {
    const recipient = id === doc._id ? doc : await col.findOne({ _id: id });
    if (!recipient || !accessAllowed(recipient)) continue;
    await notify({ key: `${doc._id}:activated:${id}`, staffId: id, to: recipient.email,
      subject: id === doc._id ? "Bienvenue dans l’équipage Écume" : "Écume · Activation confirmée",
      text: `${doc.name} · identifiant : ${doc.email}. Accès analyste actif pour ${doc.antenna ?? "Écume"}. Prochaines étapes : découvrir les spots, lire les indicateurs et vérifier Mon compte. Aucun secret de connexion ne figure dans ce récapitulatif.`,
    });
  }
  await col.updateOne({ _id: doc._id }, { $unset: { activationSummaryPending: "" } });
}
