import { listNotices } from "@/lib/auth-mail";
import { cookies } from "next/headers";
import { getCurrentStaff, STAFF_COOKIE } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { authFailure, readAuthBody, authGuard, AuthError } from "@/lib/auth-guard";
import { tokenDigest } from "@/lib/password";
import { verifyCredentials, type StaffDoc, type StaffSessionDoc } from "@/lib/staff";
const json = (data: unknown) => Response.json(data, { headers: { "Cache-Control": "no-store" } });
export async function GET() {
  try { const me = await getCurrentStaff(); if (!me) throw new AuthError(401, "Connectez-vous.");
    const db = await getDb(); const current = tokenDigest((await cookies()).get(STAFF_COOKIE)?.value ?? "");
    const [sessions, keys] = await Promise.all([
      db.collection<StaffSessionDoc>("staff_sessions").find({ staffId: me._id, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).limit(20).toArray(),
      db.collection("staff_passkeys").find({ staffId: me._id }).project({ publicKey: 0, counter: 0, staffId: 0 }).toArray(),
    ]);
    return json({ notices: await listNotices(me._id), keys, sessions: sessions.map((s) => ({ id: s._id, createdAt: s.createdAt, lastSeenAt: s.lastSeenAt, expiresAt: s.expiresAt, current: s._id === current, method: s.method ?? "password", device: (s.userAgent ?? "Navigateur").includes("Mobile") ? "Navigateur mobile" : "Navigateur sur ordinateur" })), onboarding: me.onboarding ?? [], departure: me.departure });
  } catch (e) { return authFailure(e); }
}
export async function POST(request: Request) {
  try { const me = await getCurrentStaff(); if (!me) throw new AuthError(401, "Connectez-vous."); await authGuard(request, "account-security", me._id, 30);
    const d = await readAuthBody(request); const db = await getDb(); const current = tokenDigest((await cookies()).get(STAFF_COOKIE)?.value ?? "");
    if (d.action === "onboarding" && ["spots", "indicators", "preferences"].includes(d.step)) {
      await db.collection<StaffDoc>("staff").updateOne({ _id: me._id }, { $addToSet: { onboarding: d.step } }); return json({ ok: true });
    }
    if (d.action === "revoke-session" && typeof d.id === "string" && d.id !== current) {
      await db.collection<StaffSessionDoc>("staff_sessions").deleteOne({ _id: d.id.slice(0, 100), staffId: me._id }); return json({ ok: true });
    }
    if (d.action === "revoke-others") {
      await db.collection<StaffSessionDoc>("staff_sessions").deleteMany({ staffId: me._id, _id: { $ne: current } }); return json({ ok: true });
    }
    if (d.action === "remove-key" && typeof d.id === "string" && typeof d.password === "string" && d.password.length <= 128) {
      const proof = await verifyCredentials(me.email, d.password);
      if (!proof.ok) throw new AuthError(403, "Confirmez votre mot de passe.");
      await db.collection<{ _id: string; staffId: string }>("staff_passkeys").deleteOne({ _id: d.id.slice(0, 2048), staffId: me._id }); return json({ ok: true });
    }
    throw new AuthError(422, "Action indisponible.");
  } catch (e) { return authFailure(e); }
}
