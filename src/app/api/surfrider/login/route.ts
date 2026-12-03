import { cookies } from "next/headers";
import { LOGIN_PATH, STAFF_COOKIE, safeNext, staffCookieOptions } from "@/lib/auth";
import { createSession, deleteSession, verifyCredentials } from "@/lib/staff";
import { loginInput } from "@/lib/staff-input";
import { fail, json, readJson } from "@/lib/api";
import { authGuard, authFailure, rateLimit } from "@/lib/auth-guard";

/**
 * Connexion du personnel Surfrider (e-mail + mot de passe vérifiés en base).
 * JSON pour l'interface ; formulaire HTML classique accepté (redirection) si JavaScript est indisponible.
 */
export async function POST(request: Request) {
  try {
  await authGuard(request, "login-global", "global", 120);
  const isForm = (request.headers.get("content-type") ?? "").includes("form");
  const raw = isForm ? Object.fromEntries(await request.formData()) : await readJson(request);
  const parsed = loginInput.safeParse(raw);
  const next = safeNext((raw as { next?: unknown } | null)?.next);

  const back = (code: string, status: number, message: string, extra: Record<string, unknown> = {}) => {
    if (!isForm) return fail(status, message, { code, ...extra });
    const url = new URL(LOGIN_PATH, request.url);
    url.searchParams.set("erreur", code);
    if (next !== "/surfrider") url.searchParams.set("next", next);
    return Response.redirect(url, 303);
  };

  if (!parsed.success) return back("invalid", 422, parsed.error.issues[0]?.message ?? "Identifiants invalides");

  await rateLimit("login-email", parsed.data.email.toLowerCase(), 10);
  const result = await verifyCredentials(parsed.data.email, parsed.data.password);
  if (!result.ok) return back("invalid", 401, "Connexion refusée. Vérifiez vos identifiants ou réessayez plus tard.");
  await deleteSession((await cookies()).get(STAFF_COOKIE)?.value);

  const { token } = await createSession(result.staff._id, request.headers.get("user-agent") ?? undefined, "password", result.staff.authVersion ?? 0);
  (await cookies()).set(STAFF_COOKIE, token, staffCookieOptions);
  if (isForm) return Response.redirect(new URL(next, request.url), 303);
  return json({ ok: true, name: result.staff.name, next }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) { return authFailure(e); }
}
