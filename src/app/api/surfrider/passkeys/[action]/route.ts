import { cookies } from "next/headers";
import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse, type AuthenticationResponseJSON, type RegistrationResponseJSON, type WebAuthnCredential } from "@simplewebauthn/server";
import { getCurrentStaff, safeNext, STAFF_COOKIE, staffCookieOptions } from "@/lib/auth";
import { readAuthBody, authGuard, authFailure, AuthError, rateLimit } from "@/lib/auth-guard";
import { trustedAuthOrigin } from "@/lib/auth-policy";
import { getDb } from "@/lib/mongodb";
import { createSession, deleteSession, verifyCredentials, type StaffDoc } from "@/lib/staff";
import { newSessionToken, tokenDigest } from "@/lib/password";
import { accessAllowed } from "@/lib/lifecycle-policy";
import { notify } from "@/lib/auth-mail";

interface Challenge { _id: string; challenge: string; kind: "login" | "register"; staffId?: string; sessionDigest?: string; expiresAt: Date }
interface Passkey { _id: string; staffId: string; publicKey: string; counter: number; transports?: WebAuthnCredential["transports"]; label: string; createdAt: Date; lastUsedAt?: Date }
const COOKIE = "es_webauthn";
const json = (data: unknown) => Response.json(data, { headers: { "Cache-Control": "no-store" } });
export async function POST(request: Request, ctx: { params: Promise<{ action: string }> }) {
  try {
    const { action } = await ctx.params;
    await authGuard(request, "passkey-global", "global", 100);
    const origin = trustedAuthOrigin(request); const rpID = new URL(origin).hostname;
    const body = await readAuthBody(request);
    const db = await getDb(); const challenges = db.collection<Challenge>("auth_challenges"); const keys = db.collection<Passkey>("staff_passkeys");
    await challenges.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await keys.createIndex({ staffId: 1 });
    const jar = await cookies();
    const me = await getCurrentStaff();
    if (action === "options" || action === "register-options") {
      const kind = action === "options" ? "login" : "register";
      if (kind === "register") {
        if (!me) throw new AuthError(401, "Connectez-vous avant d’ajouter une clé.");
        await rateLimit("passkey-register", me._id, 5);
        const proof = typeof body.password === "string" && body.password.length <= 128 ? await verifyCredentials(me.email, body.password) : null;
        if (!proof?.ok || proof.staff._id !== me._id) throw new AuthError(403, "Confirmez votre mot de passe avant d’ajouter une clé.");
        if (await keys.countDocuments({ staffId: me._id }) >= 5) throw new AuthError(422, "Vous pouvez conserver cinq clés d’accès. Retirez une ancienne clé avant d’en ajouter une.");
      }
      const options = kind === "login"
        ? await generateAuthenticationOptions({ rpID, userVerification: "required", timeout: 60000 })
        : await generateRegistrationOptions({ rpName: "Écume", rpID, userName: me!.email, userDisplayName: me!.name, userID: new TextEncoder().encode(me!._id), attestationType: "none", authenticatorSelection: { residentKey: "required", userVerification: "required" }, supportedAlgorithmIDs: [-7, -257], excludeCredentials: (await keys.find({ staffId: me!._id }).toArray()).map((k) => ({ id: k._id, transports: k.transports })) });
      const old = jar.get(COOKIE)?.value;
      if (old) await challenges.deleteOne({ _id: tokenDigest(old) });
      const binding = newSessionToken();
      await challenges.insertOne({ _id: tokenDigest(binding), challenge: options.challenge, kind, ...(kind === "register" ? { staffId: me!._id, sessionDigest: tokenDigest(jar.get(STAFF_COOKIE)?.value ?? "") } : {}), expiresAt: new Date(Date.now() + 5 * 60_000) });
      jar.set(COOKIE, binding, { ...staffCookieOptions, maxAge: 300 });
      return json(options);
    }
    if (action !== "verify" && action !== "register-verify") throw new AuthError(404, "Action introuvable.");
    const binding = jar.get(COOKIE)?.value;
    if (!binding) throw new AuthError(400, "La demande a expiré. Recommencez.");
    const kind = action === "verify" ? "login" : "register";
    // Atomic consumption: even a failed verification cannot replay this challenge.
    const challenge = await challenges.findOneAndDelete({ _id: tokenDigest(binding), kind, expiresAt: { $gt: new Date() } });
    jar.delete(COOKIE);
    if (!challenge || typeof body.response?.id !== "string" || body.response.id.length > 2048) throw new AuthError(400, "Vérification de la clé impossible. Recommencez.");
    if (kind === "register") {
      if (!me || challenge.staffId !== me._id || challenge.sessionDigest !== tokenDigest(jar.get(STAFF_COOKIE)?.value ?? "")) throw new AuthError(403, "Reconnectez-vous avant d’ajouter cette clé.");
      let verification;
      try { verification = await verifyRegistrationResponse({ response: body.response as RegistrationResponseJSON, expectedChallenge: challenge.challenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true }); }
      catch { throw new AuthError(400, "La clé n’a pas pu être vérifiée."); }
      if (!verification.verified) throw new AuthError(400, "La clé n’a pas pu être vérifiée.");
      const { credential } = verification.registrationInfo;
      await keys.insertOne({ _id: credential.id, staffId: me._id, publicKey: Buffer.from(credential.publicKey).toString("base64"), counter: credential.counter, transports: credential.transports, label: typeof body.label === "string" ? body.label.trim().slice(0, 60) || "Ma clé d’accès" : "Ma clé d’accès", createdAt: new Date() });
      await notify({ key: `key-added:${tokenDigest(credential.id)}`, staffId: me._id, to: me.email, subject: "Écume · Une clé d’accès a été ajoutée", text: "Une nouvelle clé d’accès est liée à votre compte. Si vous n’êtes pas à l’origine de cette action, contactez votre équipe et retirez cette clé depuis Mon compte." });
      return json({ ok: true });
    }
    const key = await keys.findOne({ _id: body.response.id });
    if (!key) throw new AuthError(401, "Cette clé ne permet pas de vous connecter.");
    const owner = await db.collection<StaffDoc>("staff").findOne({ _id: key.staffId });
    if (!owner || !accessAllowed(owner)) throw new AuthError(401, "Cette clé ne permet pas de vous connecter.");
    let verification;
    try { verification = await verifyAuthenticationResponse({ response: body.response as AuthenticationResponseJSON, expectedChallenge: challenge.challenge, expectedOrigin: origin, expectedRPID: rpID, credential: { id: key._id, publicKey: new Uint8Array(Buffer.from(key.publicKey, "base64")), counter: key.counter, transports: key.transports }, requireUserVerification: true }); }
    catch { throw new AuthError(401, "La vérification a échoué. Réessayez avec votre clé."); }
    if (!verification.verified) throw new AuthError(401, "La vérification a échoué.");
    const updated = await keys.updateOne({ _id: key._id, counter: key.counter }, { $set: { counter: verification.authenticationInfo.newCounter, lastUsedAt: new Date() } });
    if (!updated.matchedCount) throw new AuthError(409, "La clé a été utilisée simultanément. Recommencez.");
    await deleteSession(jar.get(STAFF_COOKIE)?.value);
    const { token } = await createSession(owner._id, request.headers.get("user-agent") ?? undefined, "passkey", owner.authVersion ?? 0);
    jar.set(STAFF_COOKIE, token, staffCookieOptions);
    await db.collection<StaffDoc>("staff").updateOne({ _id: owner._id }, { $set: { lastLoginAt: new Date() } });
    return json({ ok: true, next: safeNext(body.next) });
  } catch (e) { return authFailure(e); }
}
