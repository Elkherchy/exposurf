import { randomUUID } from "node:crypto";
import { collections, getSpot } from "@/lib/data";
import { reportInput } from "@/lib/domain";
import { getCurrentUserId } from "@/lib/auth";
import { fail, invalid, json, readJson } from "@/lib/api";

/** Signaler une pollution, avec ou sans session (US13). */
export async function POST(request: Request) {
  const parsed = reportInput.safeParse(await readJson(request));
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getSpot(parsed.data.spotId))) return fail(404, "Spot inconnu");

  const { reports } = await collections();
  const doc = {
    _id: randomUUID(),
    spotId: parsed.data.spotId,
    userId: await getCurrentUserId(),
    types: parsed.data.types,
    comment: parsed.data.comment || undefined,
    createdAt: new Date(),
  };
  await reports.insertOne(doc);
  return json({ id: doc._id }, { status: 201 });
}
