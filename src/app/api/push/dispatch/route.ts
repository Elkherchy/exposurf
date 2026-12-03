import { timingSafeEqual } from "node:crypto";
import { dispatchReminders } from "@/lib/push";
import { fail, json } from "@/lib/api";

/** Diagnostic ou planificateur externe. Le worker Docker n'a pas besoin d'appeler cette route. */
export async function POST(request: Request) {
  const secret = process.env.PUSH_CRON_SECRET;
  const supplied = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret ?? ""}`;
  const actualBytes = Buffer.from(supplied);
  const expectedBytes = Buffer.from(expected);
  if (!secret || actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) return fail(401, "Planificateur non autorisé");
  const result = await dispatchReminders();
  return json(result, { status: result.configured ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
