import { timingSafeEqual } from "node:crypto";
import { processLifecycleDue } from "@/lib/staff-lifecycle";
import { authFailure } from "@/lib/auth-guard";
export async function GET(request: Request) {
  const expected = process.env.CRON_SECRET;
  const supplied = request.headers.get("authorization") ?? "";
  const actual = Buffer.from(supplied); const wanted = Buffer.from(`Bearer ${expected}`);
  if (!expected || actual.length !== wanted.length || !timingSafeEqual(actual, wanted)) return Response.json({ error: "Non autorisé" }, { status: 401 });
  try { return Response.json(await processLifecycleDue(), { headers: { "Cache-Control": "no-store" } }); }
  catch (e) { return authFailure(e); }
}
