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
