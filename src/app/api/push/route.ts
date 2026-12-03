import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { fail, invalid, json, readJson, sameOrigin } from "@/lib/api";
import { pushSubscriptionInput } from "@/lib/push-policy";
import { deviceId, pushStatus, reconcileUserReminders, vapidConfiguration } from "@/lib/push";
import { pushStore } from "@/lib/push-store";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return fail(401, "Créez d’abord votre profil");
  const status = await pushStatus(user._id);
  const id = request.nextUrl.searchParams.get("device");
  const { devices } = await pushStore();
  const subscribed = Boolean(id && /^[a-f0-9]{64}$/.test(id) && await devices.findOne({ _id: id, userId: user._id }));
  return json({ ...status, subscribed }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail(403, "Origine non autorisée");
  const user = await getCurrentUser();
  if (!user) return fail(401, "Créez d’abord votre profil");
  if (!vapidConfiguration()) return fail(503, "Les clés Web Push ne sont pas encore configurées sur le serveur");
  const parsed = pushSubscriptionInput.safeParse(await readJson(request));
  if (!parsed.success) return invalid(parsed.error);
  const { devices } = await pushStore();
  const id = deviceId(parsed.data.endpoint);
  const now = new Date();
  await devices.updateOne({ _id: id }, { $set: { userId: user._id, ...parsed.data, updatedAt: now }, $setOnInsert: { createdAt: now } }, { upsert: true });
  // Cinq appareils au maximum par profil ; l'appareil qui vient de s'abonner est conservé.
  const oldest = await devices.find({ userId: user._id, _id: { $ne: id } }).sort({ updatedAt: -1 }).skip(4).toArray();
  if (oldest.length) await devices.deleteMany({ _id: { $in: oldest.map((d) => d._id) }, userId: user._id });
  await reconcileUserReminders(user);
  return json({ id, subscribed: true }, { status: 201 });
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return fail(403, "Origine non autorisée");
  const user = await getCurrentUser();
  if (!user) return fail(401, "Créez d’abord votre profil");
  const body = await readJson(request) as { id?: unknown } | null;
  if (typeof body?.id !== "string" || !/^[a-f0-9]{64}$/.test(body.id)) return fail(422, "Appareil invalide");
  const { devices } = await pushStore();
  await devices.deleteOne({ _id: body.id, userId: user._id });
  return json({ ok: true });
}
