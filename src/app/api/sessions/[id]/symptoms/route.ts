import { collections } from "@/lib/data";
import { symptomsInput } from "@/lib/domain";
import { getCurrentUser } from "@/lib/auth";
import { fail, invalid, json, readJson } from "@/lib/api";
import { cancelSessionReminders } from "@/lib/push";

/** Suivi santé à J+1 ou J+2 (US09). Une liste vide = « rien à signaler ». */
export async function POST(request: Request, ctx: RouteContext<"/api/sessions/[id]/symptoms">) {
  const user = await getCurrentUser();
  if (!user) return fail(401, "Créez d’abord votre profil");
  if (!user.consentHealth) return fail(403, "Activez le partage des données de santé dans votre profil");

  const parsed = symptomsInput.safeParse(await readJson(request));
  if (!parsed.success) return invalid(parsed.error);
  const { id } = await ctx.params;

  const { sessions } = await collections();
  const session = await sessions.findOne({ _id: id, userId: user._id });
  if (!session) return fail(404, "Session introuvable");
  if (session.tracking?.source === "watch_demo") return fail(400, "Le suivi santé est réservé aux sessions réelles");
  const elapsedHours = (Date.now() - session.endedAt.getTime()) / 3600_000;
  const earliest = parsed.data.day === 1 ? 24 : parsed.data.day === 2 ? 48 : 68;
  if (elapsedHours < earliest || elapsedHours > 7 * 24) return fail(400, "Ce suivi n’est pas encore disponible ou a expiré");

  const entry = { ...parsed.data, at: new Date() };
  await sessions.updateOne(
    { _id: id, userId: user._id },
    [{ $set: { symptoms: { $concatArrays: [{ $filter: { input: "$symptoms", as: "entry", cond: { $ne: ["$$entry.day", entry.day] } } }, { $literal: [entry] }] } } }],
  );
  await cancelSessionReminders(user._id, id, [entry.day === 1 ? "health_24h" : "health_48h"]);
  return json({ ok: true });
}
