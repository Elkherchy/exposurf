import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { STAFF_COOKIE, staffCookieOptions } from "@/lib/auth";
import { countStaff, createSession, createStaff } from "@/lib/staff";
import { setupInput } from "@/lib/staff-input";
import { authFailure, readAuthBody, authGuard, AuthError } from "@/lib/auth-guard";
import { getDb } from "@/lib/mongodb";

/** The installation secret is operator-supplied; the fixed lock prevents concurrent bootstrap. */
export async function POST(request: Request) {
  try {
    await authGuard(request, "setup", "global", 5);
    const raw = await readAuthBody(request);
    const secret = process.env.AUTH_SETUP_SECRET;
    if (process.env.NODE_ENV === "production" || secret) {
      const expected = Buffer.from(secret ?? ""); const supplied = Buffer.from(typeof raw?.setupKey === "string" ? raw.setupKey.slice(0, 256) : "");
      if (expected.length < 24 || supplied.length !== expected.length || !timingSafeEqual(expected, supplied)) throw new AuthError(403, "Clé d’installation invalide. Contactez le responsable de l’espace.");
    }
    if (await countStaff()) throw new AuthError(409, "L’espace est déjà configuré. Connectez-vous.");
    const parsed = setupInput.safeParse(raw);
    if (!parsed.success) throw new AuthError(422, parsed.error.issues[0]?.message ?? "Vérifiez le formulaire.");
    const db = await getDb(); const lock = db.collection("auth_system");
    try { await lock.insertOne({ _id: "bootstrap" as never, createdAt: new Date() }); }
    catch { throw new AuthError(409, "L’installation est déjà en cours ou terminée."); }
    try {
      const staff = await createStaff({ ...parsed.data, role: "admin" });
      const { token } = await createSession(staff._id, request.headers.get("user-agent") ?? undefined);
      (await cookies()).set(STAFF_COOKIE, token, staffCookieOptions);
      return Response.json({ ok: true, name: staff.name }, { status: 201, headers: { "Cache-Control": "no-store" } });
    } catch (e) {
      if (!(await countStaff())) await lock.deleteOne({ _id: "bootstrap" as never });
      throw e;
    }
  } catch (e) { return authFailure(e); }
}
