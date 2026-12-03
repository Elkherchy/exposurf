import { collections, getSpot } from "@/lib/data";
import { tryRawForecast } from "@/lib/conditions";
import { summarize } from "@/lib/forecast";
import { computeRisk, exposure } from "@/lib/risk";
import { sessionInput, type ConditionsSnapshot, type SessionDoc } from "@/lib/domain";
import { getCurrentUser, getCurrentUserId } from "@/lib/auth";
import { fail, invalid, isDuplicateKey, json, readJson } from "@/lib/api";
import { completeSessionReminders } from "@/lib/push";

const HOUR = 3600_000;

/** Enregistrer une session et sa fiche (US03, US04, US05). Idempotent sur clientId. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return fail(401, "Créez d’abord votre profil");
  const uid = user._id;

  const parsed = sessionInput.safeParse(await readJson(request));
  if (!parsed.success) return invalid(parsed.error);
  const input = parsed.data;

  const spot = await getSpot(input.spotId);
  if (!spot) return fail(404, "Spot inconnu");

  // Conditions au moment de la session : fiables si elle date de moins de 3 jours (fenêtre Open-Meteo).
  const now = new Date();
  const recent = now.getTime() - input.startedAt.getTime() < 70 * HOUR;
  const raw = recent ? await tryRawForecast(spot.lat, spot.lon) : null;
  const at = raw ? summarize(raw, input.startedAt) : null;
  const conditions: ConditionsSnapshot = {
    waveHeight: at?.waveHeight ?? null,
    wavePeriod: at?.wavePeriod ?? null,
    seaTemperature: at?.seaTemperature ?? null,
    windSpeed: at?.windSpeed ?? null,
    rain72h: at?.rain72h ?? null,
    uv: at?.uv ?? null,
  };

  const { sessions, reports } = await collections();
  const recentReports = await reports.countDocuments({
    spotId: spot._id,
    createdAt: { $gte: new Date(input.startedAt.getTime() - 48 * HOUR), $lte: input.endedAt },
  });
  const risk = computeRisk({ rain72h: conditions.rain72h, quality: spot.qsb.quality, recentReports });
  const durationMin = Math.round((input.endedAt.getTime() - input.startedAt.getTime()) / 60_000);

  const doc: SessionDoc = {
    _id: input.clientId,
    userId: uid,
    spotId: spot._id,
    activity: input.activity,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    durationMin,
    crowd: input.crowd,
    products: input.products,
    pollutions: input.pollutions,
    swallowed: input.swallowed,
    comment: input.comment || undefined,
    conditions,
    risk: { score: risk.score, level: risk.level },
    exposure: exposure(durationMin, risk.score),
    symptoms: [],
    tracking: input.tracking,
    ...(input.tracking?.source === "watch_demo" ? { demo: true } : {}),
    createdAt: now,
  };

  try {
    await sessions.insertOne(doc);
  } catch (error) {
    if (!isDuplicateKey(error)) throw error;
    const existing = await sessions.findOne({ _id: input.clientId, userId: uid });
    if (!existing) return fail(409, "Identifiant de session déjà utilisé");
    await completeSessionReminders(user, existing);
    return json({ id: existing._id, risk: existing.risk, exposure: existing.exposure, duplicate: true });
  }

  await completeSessionReminders(user, doc);
  return json({ id: doc._id, risk, exposure: doc.exposure }, { status: 201 });
}

/** Historique du surfeur connecté. */
export async function GET() {
  const uid = await getCurrentUserId();
  if (!uid) return fail(401, "Créez d’abord votre profil");
  const { sessions } = await collections();
  const list = await sessions.find({ userId: uid }, { projection: { userId: 0 } }).sort({ startedAt: -1 }).limit(200).toArray();
  return json(list);
}
