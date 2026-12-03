/** Pure HTTP policies. No database imports: also used by the proxy. */
export function trustedAuthOrigin(request: Request): string {
  const configured = process.env.AUTH_ORIGIN;
  const origin = new URL(configured || new URL(request.url).origin);
  if (origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) throw new Error("AUTH_ORIGIN doit être une origine sans chemin.");
  if (process.env.NODE_ENV === "production" && (!configured || origin.protocol !== "https:")) throw new Error("Configurez AUTH_ORIGIN en HTTPS avant d’ouvrir l’authentification.");
  if (!configured && !["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)) throw new Error("Origine d’authentification non configurée.");
  return origin.origin;
}
export function sameOriginMutation(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin === trustedAuthOrigin(request) && request.headers.get("sec-fetch-site") !== "cross-site";
}
export function bearerToken(request: Request): string | null {
  const value = request.headers.get("authorization");
  return value && /^Bearer [A-Za-z0-9_-]{43}$/.test(value) ? value.slice(7) : null;
}
