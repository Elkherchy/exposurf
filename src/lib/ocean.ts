import type { ReportDoc, SessionDoc, SpotDoc } from "./domain";

const HOUR = 3600_000;
export const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Une démonstration déterministe, jamais présentée comme une mesure de capteur. */
export function watchDemo(elapsedSeconds: number) {
  const seconds = Math.max(0, Math.floor(elapsedSeconds));
  const cycles = Math.floor(seconds / 90);
  const phase = seconds % 90;
  return {
    source: "watch_demo" as const,
    paddleSeconds: cycles * 70 + Math.min(phase, 70),
    ridingSeconds: cycles * 20 + Math.max(0, phase - 70),
    waves: cycles + Number(phase > 70),
    phase: phase >= 70 ? "Glisse" : "Rame",
  };
}

/** Barème de démonstration : ce score n'est pas une mesure de qualité de l'eau. */
export function ecoGestures(products: string[]) {
  return Math.max(0, 100 - products.filter((p) => ["fuel", "cigarette", "paint", "pesticides"].includes(p)).length * 25);
}

export function parseVoiceLog(text: string, spots: { id: string; label: string }[]) {
  const input = normalize(text);
  // Une ville peut correspondre à plusieurs spots : on laisse alors le choix à la personne.
  const matches = spots.filter((s) => normalize(s.label).split(",").some((part) => part.trim().length > 2 && input.includes(part.trim())));
  const hours = input.match(/(\d+(?:[.,]\d+)?)\s*(?:heures?|h\b)/);
  const minutes = input.match(/(\d+)\s*(?:minutes?|min\b)/);
  const durationMin = hours ? Math.round(Number(hours[1].replace(",", ".")) * 60) : minutes ? Number(minutes[1]) : undefined;
  const mentions = (pattern: RegExp) => input.split(/[,.;]/).some((clause) => pattern.test(clause) && !/\b(sans|aucun|aucune|pas de|pas mis|pas vu)\b/.test(clause));
  return {
    spotId: matches.length === 1 ? matches[0].id : undefined,
    durationMin: durationMin && durationMin <= 720 ? durationMin : undefined,
    products: [mentions(/solaire|sunscreen/) && "sunscreen", mentions(/deodorant|parfum/) && "perfume", mentions(/hydratant/) && "moisturizer", mentions(/maquillage/) && "makeup", mentions(/essence|carburant/) && "fuel"].filter((v): v is string => Boolean(v)),
    pollutions: [mentions(/plastique|bouteilles?/) && "plastic", mentions(/mousse/) && "foam", mentions(/odeur/) && "smell", mentions(/hydrocarbure|nappe d.huile/) && "oil", mentions(/meduses?/) && "jellyfish", mentions(/cuvette|toilettes?/) && "floating_object"].filter((v): v is string => Boolean(v)),
    crowd: /modere|moyen/.test(input) ? "6-20" : /bonde|beaucoup de monde/.test(input) ? "20+" : /peu de monde|calme/.test(input) ? "1-5" : undefined,
  };
}

export function communityAlert(reports: Pick<ReportDoc, "_id" | "userId" | "createdAt" | "types" | "demo">[], now: Date) {
  const recent = reports.filter((r) => !r.demo && r.userId && now.getTime() - r.createdAt.getTime() >= 0 && now.getTime() - r.createdAt.getTime() <= 12 * HOUR);
  const contributors = new Set(recent.map((r) => r.userId)).size;
  return contributors >= 3 ? { contributors, types: [...new Set(recent.flatMap((r) => r.types))] } : null;
}

export function isWinterStudy(date: Date) {
  const month = Number(date.toLocaleDateString("fr-CA", { timeZone: "Europe/Paris" }).slice(5, 7));
  return month >= 10 || month <= 4;
}

export function dueHealthCheck(sessions: SessionDoc[], now: Date): { session: SessionDoc; day: 1 | 2 } | null {
  for (const session of sessions) {
    if (session.tracking?.source === "watch_demo") continue;
    const hours = (now.getTime() - session.endedAt.getTime()) / HOUR;
    const has = (day: number) => session.symptoms.some((s) => s.day === day);
    if (hours >= 24 && hours < 48 && !has(1)) return { session, day: 1 };
    if (hours >= 48 && hours < 7 * 24 && !has(2) && !has(3)) return { session, day: 2 };
  }
  return null;
}

export function buildOceanImpact(sessions: SessionDoc[], reports: ReportDoc[], spots: SpotDoc[], months: string[]) {
  const monthOf = (date: Date) => date.toLocaleDateString("fr-CA", { timeZone: "Europe/Paris" }).slice(0, 7);
  sessions = sessions.filter((s) => months.includes(monthOf(s.startedAt)));
  reports = reports.filter((r) => months.includes(monthOf(r.createdAt)));
  const symptoms = (s: SessionDoc) => s.symptoms.some((entry) => entry.types.length > 0);
  const delayed = (s: SessionDoc) => s.symptoms.filter((entry) => {
    const hours = (entry.at.getTime() - s.endedAt.getTime()) / HOUR;
    return (entry.day === 1 || entry.day === 2) && hours >= 20 && hours <= 60;
  });
  const cohort = (list: SessionDoc[], predicate: (s: SessionDoc) => boolean) => {
    const followed = list.filter((s) => predicate(s) && delayed(s).length > 0);
    return { followed: followed.length, symptoms: followed.filter((s) => delayed(s).some((e) => e.types.length > 0)).length };
  };
  return {
    winterSessions: sessions.filter((s) => isWinterStudy(s.startedAt)).length,
    winterSymptoms: sessions.filter((s) => isWinterStudy(s.startedAt) && symptoms(s)).length,
    months,
    heatmap: spots.map((spot) => ({
      id: spot._id, name: spot.name,
      cells: months.map((month) => {
        const list = sessions.filter((s) => s.spotId === spot._id && s.startedAt.toLocaleDateString("fr-CA", { timeZone: "Europe/Paris" }).slice(0, 7) === month);
        return { sessions: list.length, symptoms: list.filter(symptoms).length, pollutions: list.filter((s) => s.pollutions.length > 0).length, reports: reports.filter((r) => r.spotId === spot._id && r.createdAt.toLocaleDateString("fr-CA", { timeZone: "Europe/Paris" }).slice(0, 7) === month).length };
      }),
    })),
    correlations: [{ _id: "all", name: "Tous les spots" }, ...spots].map((spot) => {
      const list = spot._id === "all" ? sessions : sessions.filter((s) => s.spotId === spot._id);
      const boats = (s: SessionDoc) => [s.crowd.fishingBoats, s.crowd.leisureBoats, s.crowd.sailBoats].some((b) => b === "6-20" || b === "20+");
      return { id: spot._id, name: spot.name, groups: [
        { label: "Pluie ≥ 10 mm / 72 h", ...cohort(list, (s) => s.conditions.rain72h !== null && s.conditions.rain72h >= 10) },
        { label: "Pluie < 10 mm / 72 h", ...cohort(list, (s) => s.conditions.rain72h !== null && s.conditions.rain72h < 10) },
        { label: "Bateaux : au moins 6 d’un type", ...cohort(list, boats) },
        { label: "Bateaux : moins de 6 par type", ...cohort(list, (s) => !boats(s)) },
      ] };
    }),
  };
}

export type OceanImpact = ReturnType<typeof buildOceanImpact>;
