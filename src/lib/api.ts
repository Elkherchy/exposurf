import type { ZodError } from "zod";

export const json = (data: unknown, init?: ResponseInit) => Response.json(data, init);

export const fail = (status: number, message: string, details?: unknown) =>
  Response.json({ error: message, details }, { status });

export const invalid = (error: ZodError) =>
  fail(
    422,
    "Certaines informations sont invalides",
    error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
  );

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export const isDuplicateKey = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && (error as { code: number }).code === 11000;

/** Les appels serveur sans Origin restent possibles ; un navigateur d'une autre origine est refusé. */
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const allowed = new Set([new URL(request.url).origin]);
  try { if (process.env.SITE_URL) allowed.add(new URL(process.env.SITE_URL).origin); } catch { /* Configuration incomplète. */ }
  return allowed.has(origin);
}
