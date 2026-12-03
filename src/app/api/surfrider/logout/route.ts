import { cookies } from "next/headers";
import { DEMO_COOKIE, LOGIN_PATH, STAFF_COOKIE } from "@/lib/auth";
import { deleteSession } from "@/lib/staff";
import { json } from "@/lib/api";

/** Déconnexion : la session est supprimée en base, puis le cookie. JSON pour fetch, redirection pour un formulaire. */
export async function POST(request: Request) {
  const store = await cookies();
  await deleteSession(store.get(STAFF_COOKIE)?.value);
  store.delete(STAFF_COOKIE);
  store.delete(DEMO_COOKIE);
  if (request.headers.get("accept")?.includes("application/json")) return json({ ok: true });
  return Response.redirect(new URL(LOGIN_PATH, request.url), 303);
}
