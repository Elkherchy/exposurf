import { after } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { STAFF_COOKIE, staffCookieOptions } from "@/lib/auth";
import { readAuthBody, authGuard, authFailure, AuthError, rateLimit } from "@/lib/auth-guard";
import { bearerToken, trustedAuthOrigin } from "@/lib/auth-policy";
import { activateAccess, replyToRequest, requestAccess, trackRequest } from "@/lib/staff-lifecycle";
import { createSession, deleteSession, type StaffDoc } from "@/lib/staff";
import { getDb } from "@/lib/mongodb";
import { hashPassword, newSessionToken, passwordProblem, tokenDigest } from "@/lib/password";
import { mailConfigured, notify } from "@/lib/auth-mail";
import { accessAllowed } from "@/lib/lifecycle-policy";

const email = z.string().trim().email().max(254);
const requestInput = z.object({ name: z.string().trim().min(2).max(80), email, antenna: z.string().trim().min(2).max(80), locale: z.enum(["fr", "en"]).default("fr"), timeZone: z.enum(["Africa/Nouakchott", "Europe/Paris", "Europe/Madrid", "Europe/London"]).default("Europe/Paris"), website: z.string().max(0).optional() }).strict();
const secretInput = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/), password: z.string().min(1).max(128), charter: z.boolean().optional() }).strict();
const result = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request: Request, ctx: { params: Promise<{ action: string }> }) {
  try {
    const { action } = await ctx.params;
    if (!["request", "track", "reply", "activate", "reset", "recover"].includes(action)) throw new AuthError(404, "Action introuvable.");
    await authGuard(request, `access-${action}`, "global", action === "track" ? 20000 : action === "activate" || action === "reset" ? 20 : 100);
    const data = await readAuthBody(request);
    if (action === "request") {
      const parsed = requestInput.safeParse(data);
      if (!parsed.success) throw new AuthError(422, "Vérifiez votre nom, votre adresse e-mail et votre antenne.");
      await rateLimit("access-email", parsed.data.email.toLowerCase(), 5);
      const { website: _, ...input } = parsed.data;
      const { token } = await requestAccess(input);
      return result({ token }, 201);
    }
    if (action === "track" || action === "reply") {
      const token = bearerToken(request);
      if (!token) throw new AuthError(404, "Ce lien de suivi est invalide ou a expiré.");
      await rateLimit("track-token", tokenDigest(token), 500);
      if (action === "track") return result(await trackRequest(token));
      const note = z.string().trim().min(5).max(500).safeParse(data?.note);
      if (!note.success) throw new AuthError(422, "Écrivez une réponse de 5 à 500 caractères, sans donnée de santé.");
      await replyToRequest(token, note.data); return result({ ok: true });
    }
    if (action === "activate" || action === "reset") {
      const parsed = secretInput.safeParse(data);
      if (!parsed.success) throw new AuthError(422, "Vérifiez les champs et utilisez le lien personnel reçu.");
      await rateLimit("secret-use", tokenDigest(parsed.data.token), 5);
      let staffId;
      if (action === "activate") staffId = await activateAccess(parsed.data.token, parsed.data.password, parsed.data.charter === true);
      else {
        const problem = passwordProblem(parsed.data.password);
        if (problem) throw new AuthError(422, problem);
        const { hash, salt } = await hashPassword(parsed.data.password);
        const doc = await (await getDb()).collection<StaffDoc>("staff").findOneAndUpdate({ "recovery.digest": tokenDigest(parsed.data.token), "recovery.expiresAt": { $gt: new Date() }, $or: [{ status: "active" }, { status: { $exists: false } }] }, { $set: { passwordHash: hash, passwordSalt: salt, failedAttempts: 0 }, $inc: { authVersion: 1 }, $unset: { recovery: "", lockedUntil: "" } }, { returnDocument: "after" });
        if (!doc || !accessAllowed(doc)) throw new AuthError(400, "Ce lien est invalide, expiré ou déjà utilisé.");
        await (await getDb()).collection("staff_sessions").deleteMany({ staffId: doc._id });
        staffId = doc._id;
      }
      const jar = await cookies(); await deleteSession(jar.get(STAFF_COOKIE)?.value);
      const { token } = await createSession(staffId, request.headers.get("user-agent") ?? undefined);
      jar.set(STAFF_COOKIE, token, staffCookieOptions);
      return result({ ok: true, next: action === "activate" ? "/surfrider/bienvenue" : "/surfrider/compte" });
    }
    if (action === "recover") {
      const parsed = email.safeParse(data?.email);
      if (!parsed.success) throw new AuthError(422, "Saisissez une adresse e-mail valide.");
      await rateLimit("recovery-email", parsed.data.toLowerCase(), 3);
      if (!mailConfigured()) throw new AuthError(503, "La récupération par e-mail est indisponible. Utilisez votre clé d’accès ou contactez votre équipe.");
      const origin = trustedAuthOrigin(request);
      // Respond before account lookup/provider I/O to avoid revealing account existence via delivery latency.
      after(async () => { try {
      const col = (await getDb()).collection<StaffDoc>("staff");
      const doc = await col.findOne({ emailNormalized: parsed.data.toLowerCase() });
      if (doc && accessAllowed(doc)) {
        const token = newSessionToken();
        await col.updateOne({ _id: doc._id }, { $set: { recovery: { digest: tokenDigest(token), expiresAt: new Date(Date.now() + 30 * 60_000) } } });
        await notify({ key: `recovery:${doc._id}:${tokenDigest(token).slice(0, 16)}`, staffId: doc._id, to: doc.email, subject: "Écume · Réinitialiser votre phrase secrète", secret: true, text: `Ce lien personnel expire dans 30 minutes : ${origin}/recuperer#${token}\nSi vous n’avez rien demandé, ignorez ce message.` });
      }
      } catch { console.error("[ecume-auth] récupération différée interrompue"); } });
      return result({ ok: true, message: "Si un compte actif correspond à cette adresse, un lien de récupération sera envoyé." });
    }
    throw new AuthError(404, "Action introuvable.");
  } catch (e) { return authFailure(e); }
}
