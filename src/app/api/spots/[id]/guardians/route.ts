import { getCurrentUserId } from "@/lib/auth";
import { getSpot } from "@/lib/data";
import { getGuardians } from "@/lib/guardians";
import { fail, json } from "@/lib/api";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!await getSpot(id)) return fail(404, "Spot inconnu");
  return json(await getGuardians(id, (await getCurrentUserId()) ?? undefined), { headers: { "Cache-Control": "no-store" } });
}
