import { z } from "zod";
import { getCurrentStaff } from "@/lib/auth";
import { readAuthBody, authGuard, authFailure, AuthError } from "@/lib/auth-guard";
import { trustedAuthOrigin } from "@/lib/auth-policy";
import { listStaff, verifyCredentials } from "@/lib/staff";
import { cancelDeparture, decideAccess, listRequests, planDeparture, processLifecycleDue, suspendAccess } from "@/lib/staff-lifecycle";
import { manualInvitations, listNotices } from "@/lib/auth-mail";
import { getDb } from "@/lib/mongodb";
const reply = (data: unknown) => Response.json(data, { headers: { "Cache-Control": "no-store" } });
async function admin() { const me = await getCurrentStaff(); if (!me) throw new AuthError(401, "Connectez-vous."); if (me.role !== "admin") throw new AuthError(403, "Accès réservé à l’administration."); return me; }
export async function GET() {
  try { const me = await admin();
    const [requests, members, notices, receipts] = await Promise.all([listRequests(), listStaff(), listNotices(), (await getDb()).collection("staff_purge_receipts").find().sort({ at: -1 }).limit(20).toArray()]);
    return reply({ me: me._id, requests, members, notices, receipts, localDelivery: manualInvitations() });
  } catch (e) { return authFailure(e); }
}
const input = z.object({ action: z.enum(["review", "approve", "reject", "wait", "pause", "resume", "resend", "depart", "cancel-depart", "suspend", "process"]), id: z.string().max(100).optional(), version: z.number().int().nonnegative().optional(), note: z.string().trim().max(500).default(""), reviewAt: z.string().max(40).optional(), leaveAt: z.string().max(40).optional(), days: z.union([z.literal(30), z.literal(90)]).optional(), successorId: z.string().max(100).optional(), managerId: z.string().max(100).optional(), password: z.string().min(1).max(128) }).strict();
export async function POST(request: Request) {
  try { const me = await admin(); await authGuard(request, "access-admin", me._id, 30);
    const parsed = input.safeParse(await readAuthBody(request));
    if (!parsed.success) throw new AuthError(422, "Vérifiez le formulaire et confirmez avec votre mot de passe.");
    const d = parsed.data;
    const credential = await verifyCredentials(me.email, d.password);
    if (!credential.ok || credential.staff._id !== me._id) throw new AuthError(403, "La confirmation de votre identité a échoué.");
    if (d.action === "process") return reply(await processLifecycleDue());
    if (!d.id) throw new AuthError(422, "Choisissez un dossier.");
    if (d.action === "depart") {
      if (!d.leaveAt || !d.days || !d.successorId) throw new AuthError(422, "Précisez la date, la conservation et le responsable de reprise.");
      return reply(await planDeparture(d.id, me, { leaveAt: d.leaveAt, days: d.days, reason: d.note, successorId: d.successorId }));
    }
    if (d.action === "cancel-depart") { await cancelDeparture(d.id, me); return reply({ ok: true }); }
    if (d.action === "suspend") { await suspendAccess(d.id, me); return reply({ ok: true }); }
    if (d.version === undefined) throw new AuthError(422, "Actualisez le dossier.");
    return reply(await decideAccess(d.id, d.version, d.action, me, trustedAuthOrigin(request), d.note, d.reviewAt, d.managerId));
  } catch (e) { return authFailure(e); }
}
