import { cookies } from "next/headers";
import { DEMO_COOKIE, includeDemoPref, isSurfrider, uidCookieOptions } from "@/lib/auth";
import { fail, json, readJson } from "@/lib/api";

/**
 * Afficher ou masquer les données de démonstration dans tout l'Espace Surfrider.
 * Corps JSON facultatif : { "includeDemo": boolean }. Sans corps, la préférence est inversée.
 */
export async function POST(request: Request) {
  if (!(await isSurfrider())) return fail(401, "Accès réservé à Surfrider");
  const body = (await readJson(request)) as { includeDemo?: unknown } | null;
  const next = typeof body?.includeDemo === "boolean" ? body.includeDemo : !(await includeDemoPref());

  const store = await cookies();
  if (next) store.delete(DEMO_COOKIE);
  else store.set(DEMO_COOKIE, "0", { ...uidCookieOptions, maxAge: 60 * 60 * 24 * 30 });
  return json({ includeDemo: next });
}

export async function GET() {
  if (!(await isSurfrider())) return fail(401, "Accès réservé à Surfrider");
  return json({ includeDemo: await includeDemoPref() });
}
