import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSpot } from "@/lib/data";
import { fail, invalid, isDuplicateKey, json, readJson, sameOrigin } from "@/lib/api";
import { finishedDraftInput } from "@/lib/push-policy";
import { cancelSessionReminders, saveFinishedDraft } from "@/lib/push";
import { pushStore } from "@/lib/push-store";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return fail(401, "Créez d’abord votre profil");
  const id = request.nextUrl.searchParams.get("id");
  const { drafts } = await pushStore();
  const list = await drafts.find({ userId: user._id, expiresAt: { $gt: new Date() }, ...(id ? { _id: id } : {}) }, { projection: { userId: 0 } }).sort({ endedAt: -1 }).limit(30).toArray();
  return json({ drafts: list }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail(403, "Origine non autorisée");
  const user = await getCurrentUser();
  if (!user) return fail(401, "Créez d’abord votre profil");
  const parsed = finishedDraftInput.safeParse(await readJson(request));
  if (!parsed.success) return invalid(parsed.error);
  if (!await getSpot(parsed.data.spotId)) return fail(404, "Spot inconnu");
  try {
    if (!await saveFinishedDraft(user, parsed.data)) return fail(409, "Cet identifiant de session est déjà utilisé");
  } catch (error) { if (isDuplicateKey(error)) return fail(409, "Cet identifiant de session est déjà utilisé"); throw error; }
  return json({ id: parsed.data.clientId, scheduled: !parsed.data.simulated }, { status: 201 });
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return fail(403, "Origine non autorisée");
  const user = await getCurrentUser();
  if (!user) return fail(401, "Créez d’abord votre profil");
  const body = await readJson(request) as { id?: unknown } | null;
  if (typeof body?.id !== "string") return fail(422, "Session invalide");
  const { drafts } = await pushStore();
  await drafts.deleteOne({ _id: body.id, userId: user._id });
  await cancelSessionReminders(user._id, body.id);
  return json({ ok: true });
}
