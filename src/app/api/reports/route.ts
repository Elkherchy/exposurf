import { randomUUID } from "node:crypto";
import { collections, getSpot } from "@/lib/data";
import { reportInput } from "@/lib/domain";
import { getCurrentUser } from "@/lib/auth";
import { fail, invalid, json, readJson } from "@/lib/api";
import type { NextRequest } from "next/server";

/** Observations publiques réelles, sans identifiant ni commentaire libre. */
export async function GET(request: NextRequest) {
  const { reports } = await collections();
  const spotId = request.nextUrl.searchParams.get("spot");
  const list = await reports.find({ demo: { $ne: true }, createdAt: { $gte: new Date(Date.now() - 7 * 86400_000) }, ...(spotId ? { spotId } : {}) }, { projection: { userId: 0, comment: 0 } }).sort({ createdAt: -1 }).limit(200).toArray();
  return json({ reports: list, updatedAt: new Date() }, { headers: { "Cache-Control": "no-store" } });
}

/** Signaler une pollution, avec ou sans session (US13). */
export async function POST(request: Request) {
  const parsed = reportInput.safeParse(await readJson(request));
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getSpot(parsed.data.spotId))) return fail(404, "Spot inconnu");

  const { reports } = await collections();
  const doc = {
    _id: randomUUID(),
    spotId: parsed.data.spotId,
    userId: (await getCurrentUser())?._id ?? null,
    types: parsed.data.types,
    comment: parsed.data.comment || undefined,
    createdAt: new Date(),
  };
  await reports.insertOne(doc);
  return json({ id: doc._id }, { status: 201 });
}
