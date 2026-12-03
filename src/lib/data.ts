import { connection } from "next/server";
import { badgesOf, newlyEarned, nextGoal, type Badge, type ProgressSession } from "./progress";
import { getDb } from "./mongodb";
import { tryRawForecast } from "./conditions";
import { summarize, TIMEZONE, type Conditions } from "./forecast";
import { computeRisk, type Risk } from "./risk";
import { buildOceanImpact, communityAlert, dueHealthCheck, type OceanImpact } from "./ocean";
import {
  ACTIVITIES,
  CROWD_FIELDS,
  SYMPTOMS,
  labelOf,
  type ReportDoc,
  type SessionDoc,
  type SpotDoc,
  type UserDoc,
} from "./domain";

const HOUR = 3600_000;
const DAY = 24 * HOUR;

/**
 * Avec Cache Components, lire l'heure ou la base pendant le prérendu est interdit :
 * on marque d'abord le rendu comme dynamique (lié à la requête).
 */
export async function requestTime(): Promise<Date> {
  await connection();
  return new Date();
}

export async function collections() {
  await connection();
  const db = await getDb();
  return {
    spots: db.collection<SpotDoc>("spots"),
    users: db.collection<UserDoc>("users"),
    sessions: db.collection<SessionDoc>("sessions"),
    reports: db.collection<ReportDoc>("reports"),
  };
}

/* ------------------------------------------------------------------ */
/* Spots en direct                                                      */
/* ------------------------------------------------------------------ */

export interface SpotLive {
  spot: SpotDoc;
  conditions: Conditions | null;
  risk: Risk;
  communityAlert: ReturnType<typeof communityAlert>;
}

export async function getSpots(): Promise<SpotDoc[]> {
  const { spots } = await collections();
  return spots.find().sort({ name: 1 }).toArray();
}

export async function getSpot(id: string): Promise<SpotDoc | null> {
  const { spots } = await collections();
  return spots.findOne({ _id: id });
}

export async function getSpotLive(spot: SpotDoc, now: Date): Promise<SpotLive> {
  const { reports, sessions } = await collections();
  const [raw, recentReports, reportList, sessionReports] = await Promise.all([
    tryRawForecast(spot.lat, spot.lon),
    reports.countDocuments({ spotId: spot._id, createdAt: { $gte: new Date(now.getTime() - 2 * DAY) } }),
    reports.find({ spotId: spot._id, demo: { $ne: true }, createdAt: { $gte: new Date(now.getTime() - 12 * HOUR), $lte: now } }).toArray(),
    sessions.find({ spotId: spot._id, demo: { $ne: true }, "pollutions.0": { $exists: true }, endedAt: { $gte: new Date(now.getTime() - 12 * HOUR), $lte: now } }, { projection: { _id: 1, userId: 1, pollutions: 1, endedAt: 1 } }).toArray(),
  ]);
  const conditions = raw ? summarize(raw, now) : null;
  const risk = computeRisk({
    rain72h: conditions?.rain72h ?? null,
    quality: spot.qsb.quality,
    recentReports,
  });
  return { spot, conditions, risk, communityAlert: communityAlert([...reportList, ...sessionReports.map((s) => ({ _id: s._id, userId: s.userId, createdAt: s.endedAt, types: s.pollutions }))], now) };
}

export async function getSpotsLive(now: Date): Promise<SpotLive[]> {
  const spots = await getSpots();
  return Promise.all(spots.map((spot) => getSpotLive(spot, now)));
}

export async function getRecentReports(now: Date, days = 7) {
  const { reports } = await collections();
  return reports
    .find({ createdAt: { $gte: new Date(now.getTime() - days * DAY) } })
    .sort({ createdAt: -1 })
    .limit(200)
    .toArray();
}

/* ------------------------------------------------------------------ */
/* Espace surfeur                                                       */
/* ------------------------------------------------------------------ */

export interface SymptomCheck {
  session: SessionDoc;
  day: 1 | 2 | 3;
}

export interface UserOverview {
  monthSessions: number;
  monthMinutes: number;
  monthExposure: number;
  totalSessions: number;
  weekStreak: number;
  sessions: SessionDoc[];
  pendingCheck: SymptomCheck | null;
}

/** Lundi 00:00 (heure de Paris approximée par l'heure locale du serveur) de la semaine de `d`. */
function weekKey(d: Date) {
  const local = new Date(d.toLocaleString("en-US", { timeZone: TIMEZONE }));
  const day = (local.getDay() + 6) % 7;
  local.setHours(0, 0, 0, 0);
  local.setDate(local.getDate() - day);
  return local.toISOString().slice(0, 10);
}

export function weekStreak(dates: Date[], now: Date): number {
  const weeks = new Set(dates.map(weekKey));
  let streak = 0;
  const cursor = new Date(now);
  // La semaine en cours compte si elle a déjà une session ; sinon on part de la précédente.
  if (!weeks.has(weekKey(cursor))) cursor.setDate(cursor.getDate() - 7);
  while (weeks.has(weekKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 7);
  }
  return streak;
}

export function dueSymptomCheck(sessions: SessionDoc[], now: Date): SymptomCheck | null {
  return dueHealthCheck(sessions, now);
}

export async function getUserOverview(userId: string, now: Date, focusSessionId?: string): Promise<UserOverview> {
  const { sessions } = await collections();
  const list = await sessions.find({ userId }).sort({ startedAt: -1 }).limit(200).toArray();
  const monthKey = now.toLocaleDateString("fr-CA", { timeZone: TIMEZONE }).slice(0, 7);
  const thisMonth = list.filter(
    (s) => s.startedAt.toLocaleDateString("fr-CA", { timeZone: TIMEZONE }).slice(0, 7) === monthKey,
  );
  return {
    monthSessions: thisMonth.length,
    monthMinutes: thisMonth.reduce((sum, s) => sum + s.durationMin, 0),
    monthExposure: Math.round(thisMonth.reduce((sum, s) => sum + s.exposure, 0) * 10) / 10,
    totalSessions: list.length,
    weekStreak: weekStreak(
      list.map((s) => s.startedAt),
      now,
    ),
    sessions: list,
    pendingCheck: dueSymptomCheck(focusSessionId ? [...list.filter((s) => s._id === focusSessionId), ...list.filter((s) => s._id !== focusSessionId)] : list, now),
  };
}

/* ------------------------------------------------------------------ */
/* Tableau de bord Surfrider                                            */
/* ------------------------------------------------------------------ */

/** Saison de surveillance réglementaire des eaux de baignade : grosso modo juin à septembre. */
export const isBathingSeason = (d: Date) => {
  const month = Number(d.toLocaleDateString("fr-CA", { timeZone: TIMEZONE }).slice(5, 7));
  return month >= 6 && month <= 9;
};

export interface SpotStats {
  spot: SpotDoc;
  sessions: number;
  hours: number;
  meanRisk: number;
  offSeasonShare: number;
  followedUp: number;
  withSymptoms: number;
  reports: number;
}

export interface Dashboard {
  ocean: OceanImpact;
  totals: {
    sessions: number;
    hours: number;
    surfers: number;
    offSeasonSessions: number;
    followedUp: number;
    withSymptoms: number;
    reports: number;
    demoSessions: number;
  };
  months: { month: string; inSeason: number; offSeason: number }[];
  spots: SpotStats[];
  symptoms: { id: string; label: string; count: number }[];
  crowd: { id: string; label: string; busy: number }[];
  activities: { id: string; label: string; count: number }[];
  sawDoctor: number;
}

const hasSymptoms = (s: SessionDoc) => s.symptoms.some((e) => e.types.length > 0);

export async function getDashboard(now: Date, includeDemo: boolean, monthsCount = 12): Promise<Dashboard> {
  const { sessions, reports, spots } = await collections();
  const filter = includeDemo ? {} : { demo: { $ne: true } };
  const [list, reportList, spotList] = await Promise.all([
    sessions.find(filter).toArray(),
    reports.find(filter).toArray(),
    spots.find().sort({ name: 1 }).toArray(),
  ]);

  const followed = list.filter((s) => s.symptoms.length > 0);

  // N derniers mois, du plus ancien au plus récent.
  const months = Array.from({ length: monthsCount }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (monthsCount - 1) + i, 1);
    return { month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, inSeason: 0, offSeason: 0 };
  });
  const monthIndex = new Map(months.map((m) => [m.month, m]));
  for (const s of list) {
    const key = s.startedAt.toLocaleDateString("fr-CA", { timeZone: TIMEZONE }).slice(0, 7);
    const bucket = monthIndex.get(key);
    if (!bucket) continue;
    if (isBathingSeason(s.startedAt)) bucket.inSeason++;
    else bucket.offSeason++;
  }

  // GreenSkill : un seul passage sur les sessions et les signalements (avant : un filtre complet par spot).
  const sessionsBySpot = Map.groupBy(list, (s) => s.spotId);
  const reportsBySpot = Map.groupBy(reportList, (r) => r.spotId);
  const spotsStats: SpotStats[] = spotList
    .map((spot) => {
      const own = sessionsBySpot.get(spot._id) ?? [];
      const ownFollowed = own.filter((s) => s.symptoms.length > 0);
      return {
        spot,
        sessions: own.length,
        hours: Math.round(own.reduce((sum, s) => sum + s.durationMin, 0) / 6) / 10,
        meanRisk: own.length ? Math.round(own.reduce((sum, s) => sum + s.risk.score, 0) / own.length) : 0,
        offSeasonShare: own.length ? own.filter((s) => !isBathingSeason(s.startedAt)).length / own.length : 0,
        followedUp: ownFollowed.length,
        withSymptoms: ownFollowed.filter(hasSymptoms).length,
        reports: reportsBySpot.get(spot._id)?.length ?? 0,
      };
    })
    .sort((a, b) => b.sessions - a.sessions);

  const symptomCounts = SYMPTOMS.map((sym) => ({
    id: sym.id,
    label: sym.label,
    count: list.filter((s) => s.symptoms.some((e) => e.types.includes(sym.id))).length,
  })).sort((a, b) => b.count - a.count);

  const crowd = CROWD_FIELDS.map((field) => ({
    id: field.id,
    label: labelOf(CROWD_FIELDS, field.id),
    busy: list.filter((s) => s.crowd[field.id] === "6-20" || s.crowd[field.id] === "20+").length,
  }));

  const activities = ACTIVITIES.map((a) => ({
    id: a.id,
    label: a.label,
    count: list.filter((s) => s.activity === a.id).length,
  })).sort((a, b) => b.count - a.count);

  return {
    ocean: buildOceanImpact(list, reportList, spotList, months.map((m) => m.month)),
    activities,
    sawDoctor: list.filter((s) => s.symptoms.some((e) => e.sawDoctor)).length,
    totals: {
      sessions: list.length,
      hours: Math.round(list.reduce((sum, s) => sum + s.durationMin, 0) / 60),
      surfers: new Set(list.map((s) => s.userId)).size,
      offSeasonSessions: list.filter((s) => !isBathingSeason(s.startedAt)).length,
      followedUp: followed.length,
      withSymptoms: followed.filter(hasSymptoms).length,
      reports: reportList.length,
      demoSessions: list.filter((s) => s.demo).length,
    },
    months,
    spots: spotsStats,
    symptoms: symptomCounts,
    crowd,
  };
}

/* ------------------------------------------------------------------ */
/* Listes de l'Espace Surfrider                                         */
/* ------------------------------------------------------------------ */

export interface SessionFilters {
  includeDemo: boolean;
  q?: string;
  spot?: string;
  season?: "in" | "off";
  symptoms?: boolean;
  limit?: number;
}

export async function listSessions(filters: SessionFilters) {
  const { sessions, spots } = await collections();
  const spotList = await spots.find().toArray();
  const byId = new Map(spotList.map((s) => [s._id, s]));
  const query: Record<string, unknown> = {};
  if (!filters.includeDemo) query.demo = { $ne: true };
  if (filters.symptoms) query["symptoms.types.0"] = { $exists: true };

  // Recherche plein texte simple sur le nom du spot ou la ville.
  const q = filters.q?.trim().toLowerCase();
  const spotIds = spotList
    .filter((s) => (!q || s.name.toLowerCase().includes(q) || s.city.toLowerCase().includes(q)) && (!filters.spot || s._id === filters.spot))
    .map((s) => s._id);
  query.spotId = { $in: spotIds };

  const list = await sessions
    .find(query, { projection: { userId: 0 } })
    .sort({ startedAt: -1 })
    .limit(filters.season ? 2000 : (filters.limit ?? 100))
    .toArray();
  const filtered = filters.season
    ? list.filter((s) => (filters.season === "in" ? isBathingSeason(s.startedAt) : !isBathingSeason(s.startedAt))).slice(0, filters.limit ?? 100)
    : list;
  const total = await sessions.countDocuments(query);
  return { rows: filtered.map((s) => ({ ...s, spot: byId.get(s.spotId) ?? null })), total };
}

export async function listReports(includeDemo: boolean, limit = 100) {
  const { reports, spots } = await collections();
  const [list, spotList] = await Promise.all([
    reports.find(includeDemo ? {} : { demo: { $ne: true } }).sort({ createdAt: -1 }).limit(limit).toArray(),
    spots.find().toArray(),
  ]);
  const byId = new Map(spotList.map((s) => [s._id, s]));
  return list.map((r) => ({ ...r, spot: byId.get(r.spotId) ?? null }));
}

/* ------------------------------------------------------------------ */
/* Bilan d'une session (après l'envoi de la fiche)                       */
/* ------------------------------------------------------------------ */

export interface SessionBilan {
  session: SessionDoc;
  spot: SpotDoc | null;
  /** Fiches réelles (hors démo) partagées sur ce spot, tous surfeurs confondus. */
  realOnSpot: number;
  /** Rang de cette fiche parmi les fiches réelles du spot. */
  rankOnSpot: number;
  offSeason: boolean;
  badges: Badge[];
  newBadges: Badge[];
  next: Badge | null;
  weekStreak: number;
  totalSessions: number;
}

const toProgress = (s: SessionDoc): ProgressSession => ({
  startedAt: s.startedAt,
  spotId: s.spotId,
  offSeason: !isBathingSeason(s.startedAt),
  followedUp: s.symptoms.length > 0,
  sawPollution: s.pollutions.length > 0,
});

export async function getSessionBilan(userId: string, sessionId: string, now: Date): Promise<SessionBilan | null> {
  const { sessions, reports } = await collections();
  const session = await sessions.findOne({ _id: sessionId, userId });
  if (!session) return null;
  const [mine, myReports, spot, realOnSpot, rankOnSpot] = await Promise.all([
    sessions.find({ userId }).sort({ startedAt: -1 }).limit(500).toArray(),
    reports.countDocuments({ userId }),
    getSpot(session.spotId),
    sessions.countDocuments({ spotId: session.spotId, demo: { $ne: true } }),
    sessions.countDocuments({ spotId: session.spotId, demo: { $ne: true }, createdAt: { $lte: session.createdAt } }),
  ]);
  const others = mine.filter((s) => s._id !== session._id);
  const streak = weekStreak(
    mine.map((s) => s.startedAt),
    now,
  );
  const before = badgesOf(
    others.map(toProgress),
    myReports,
    weekStreak(
      others.map((s) => s.startedAt),
      now,
    ),
  );
  const badges = badgesOf(mine.map(toProgress), myReports, streak);
  return {
    session,
    spot,
    realOnSpot,
    rankOnSpot,
    offSeason: !isBathingSeason(session.startedAt),
    badges,
    newBadges: newlyEarned(before, badges),
    next: nextGoal(badges),
    weekStreak: streak,
    totalSessions: mine.length,
  };
}

/** Objectifs du surfeur pour « Mon espace ». */
export async function getUserBadges(userId: string, now: Date) {
  const { sessions, reports } = await collections();
  const [mine, myReports] = await Promise.all([sessions.find({ userId }).limit(500).toArray(), reports.countDocuments({ userId })]);
  const badges = badgesOf(
    mine.map(toProgress),
    myReports,
    weekStreak(
      mine.map((s) => s.startedAt),
      now,
    ),
  );
  return { badges, next: nextGoal(badges) };
}

/* ------------------------------------------------------------------ */
/* Mesure d'audience maison : pages vues par jour, sans cookie ni IP    */
/* ------------------------------------------------------------------ */

interface AudienceDoc {
  _id: string; // « AAAA-MM-JJ|/chemin »
  day: string;
  path: string;
  views: number;
}

/** Pages comptées, et regroupement des pages propres à un surfeur (le bilan d'une session). */
const COUNTED: [RegExp, (path: string) => string][] = [
  [/^\/$/, (p) => p],
  [/^\/spots\/[a-z0-9-]{1,80}$/, (p) => p],
  [/^\/session$/, (p) => p],
  [/^\/session\/fiche$/, (p) => p],
  [/^\/session\/bilan\/[^/]{1,80}$/, () => "/session/bilan"],
  [/^\/(moi|carte|signaler|bienvenue|mentions-legales|confidentialite|statistiques)$/, (p) => p],
];

export function countedPath(path: string): string | null {
  for (const [pattern, map] of COUNTED) if (pattern.test(path)) return map(path);
  return null;
}

const dayOf = (d: Date) => d.toLocaleDateString("fr-CA", { timeZone: TIMEZONE });

export async function recordView(path: string, now = new Date()) {
  const counted = countedPath(path);
  if (!counted) return false;
  const db = await getDb();
  const day = dayOf(now);
  await db
    .collection<AudienceDoc>("audience")
    .updateOne({ _id: `${day}|${counted}` }, { $inc: { views: 1 }, $setOnInsert: { day, path: counted } }, { upsert: true });
  return true;
}

export async function audienceStats(now: Date, days = 30) {
  await connection();
  const db = await getDb();
  const from = dayOf(new Date(now.getTime() - (days - 1) * 86_400_000));
  const docs = await db.collection<AudienceDoc>("audience").find({ day: { $gte: from } }).toArray();
  const byDay = new Map<string, number>();
  const byPath = new Map<string, number>();
  for (const d of docs) {
    byDay.set(d.day, (byDay.get(d.day) ?? 0) + d.views);
    byPath.set(d.path, (byPath.get(d.path) ?? 0) + d.views);
  }
  const series = Array.from({ length: days }, (_, i) => {
    const day = dayOf(new Date(now.getTime() - (days - 1 - i) * 86_400_000));
    return { day, views: byDay.get(day) ?? 0 };
  });
  const today = dayOf(now);
  const todayByPath = docs.filter((d) => d.day === today).sort((a, b) => b.views - a.views);
  return {
    series,
    total: series.reduce((n, d) => n + d.views, 0),
    today: series.at(-1)?.views ?? 0,
    todayByPath: todayByPath.map((d) => ({ path: d.path, views: d.views })),
    topPaths: [...byPath.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([path, views]) => ({ path, views })),
  };
}
