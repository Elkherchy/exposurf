import { collections } from "@/lib/data";
import { symptomsInput } from "@/lib/domain";
import { getCurrentUser } from "@/lib/auth";
import { fail, invalid, json, readJson } from "@/lib/api";

/** Suivi santé à J+1 ou J+3 (US09). Une liste vide = « rien à signaler ». */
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

  const entry = { ...parsed.data, at: new Date() };
  await sessions.updateOne(
    { _id: id, userId: user._id },
    { $set: { symptoms: [...session.symptoms.filter((s) => s.day !== entry.day), entry] } },
  );
  return json({ ok: true });
}
