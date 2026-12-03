import { NextResponse, type NextRequest } from "next/server";
import { sameOriginMutation } from "@/lib/auth-policy";

/**
 * Contrôle rapide (optimiste) de l'Espace Surfrider : sans cookie de session, on ne va pas plus loin.
 * La validation réelle (session en base, non expirée, compte existant) est faite côté serveur
 * par la mise en page du back-office, chaque page et chaque route d'API.
 */
const STAFF_COOKIE = "es_staff";
const LOGIN = "/surfrider/connexion";
const PUBLIC_API = ["/api/surfrider/login", "/api/surfrider/logout", "/api/surfrider/setup", "/api/surfrider/passkeys/options", "/api/surfrider/passkeys/verify"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(STAFF_COOKIE)?.value);

  if (pathname.startsWith("/api/")) {
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
      try {
        if (!sameOriginMutation(request)) return NextResponse.json({ error: "Origine de la requête refusée." }, { status: 403 });
      } catch {
        return NextResponse.json({ error: "Authentification non configurée." }, { status: 503 });
      }
    }
    if (hasSession || PUBLIC_API.includes(pathname)) return NextResponse.next();
    return NextResponse.json({ error: "Accès réservé à Surfrider : connectez-vous." }, { status: 401 });
  }

  if (pathname.startsWith(LOGIN) || hasSession) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = LOGIN;
  url.search = "";
  url.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/surfrider/:path*", "/api/surfrider/:path*", "/api/stats", "/api/export"],
};
