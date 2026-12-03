import type { Quality, RiskLevelId } from "./domain";

/**
 * Moteur de risque ExpoSurf (cahier des charges, section 5).
 * Les seuils sont des hypothèses de travail à valider avec Surfrider.
 */

export interface RiskInput {
  rain72h: number | null; // mm cumulés sur les 72 dernières heures
  quality: Quality | null; // classement officiel QSB du site de baignade
  recentReports: number; // signalements de pollution sur le spot dans les 48 h
}

export interface RiskFactor {
  id: "rain" | "quality" | "reports";
  label: string;
  points: number;
}

export interface Risk {
  score: number; // 0 à 100
  level: RiskLevelId;
  factors: RiskFactor[];
}

export const RAIN_HEAVY_MM = 10;
export const RAIN_LIGHT_MM = 2;

const QUALITY_POINTS: Record<Quality, number> = {
  Insuffisant: 30,
  Suffisant: 15,
  Bon: 5,
  Excellent: 0,
  "Non classé": 0,
};

const formatMm = (mm: number) => `${mm.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} mm`;

export function computeRisk({ rain72h, quality, recentReports }: RiskInput): Risk {
  const factors: RiskFactor[] = [];

  if (rain72h !== null && rain72h >= RAIN_HEAVY_MM) {
    factors.push({ id: "rain", label: `${formatMm(rain72h)} de pluie en 72 h`, points: 40 });
  } else if (rain72h !== null && rain72h >= RAIN_LIGHT_MM) {
    factors.push({ id: "rain", label: `${formatMm(rain72h)} de pluie en 72 h`, points: 20 });
  }

  if (quality && QUALITY_POINTS[quality] > 0) {
    factors.push({
      id: "quality",
      label: `Eau classée « ${quality.toLowerCase()} »`,
      points: QUALITY_POINTS[quality],
    });
  }

  if (recentReports > 0) {
    factors.push({
      id: "reports",
      label:
        recentReports === 1
          ? "1 signalement de pollution en 48 h"
          : `${recentReports} signalements de pollution en 48 h`,
      points: Math.min(30, recentReports * 10),
    });
  }

  const score = Math.min(100, factors.reduce((sum, f) => sum + f.points, 0));
  return { score, level: levelOf(score), factors: factors.sort((a, b) => b.points - a.points) };
}

export function levelOf(score: number): RiskLevelId {
  if (score >= 60) return "high";
  if (score >= 30) return "moderate";
  return "low";
}

/** Exposition d'une session : durée en heures pondérée par le risque du milieu. */
export function exposure(durationMin: number, score: number): number {
  return Math.round((durationMin / 60) * (1 + score / 100) * 100) / 100;
}

export interface Alert {
  id: "uv" | "cold";
  title: string;
  detail: string;
}

export function safetyAlerts({ uvMax, seaTemperature }: { uvMax: number | null; seaTemperature: number | null }): Alert[] {
  const alerts: Alert[] = [];
  if (uvMax !== null && uvMax >= 6) {
    alerts.push({
      id: "uv",
      title: `Indice UV ${Math.round(uvMax)} aujourd’hui`,
      detail: "Lycra à manches longues et crème minérale résistante à l’eau.",
    });
  }
  if (seaTemperature !== null && seaTemperature < 12) {
    alerts.push({
      id: "cold",
      title: `Eau à ${seaTemperature.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} °C`,
      detail: "Risque d’hypothermie : combinaison 5/4 mm, chaussons et sessions courtes.",
    });
  }
  return alerts;
}

/** Libellés du drapeau, calqués sur les drapeaux de plage français. */
export const LEVEL_COPY: Record<RiskLevelId, { flag: string; title: string; hint: string }> = {
  low: {
    flag: "Drapeau vert",
    title: "Eau sans alerte",
    hint: "Aucun facteur de pollution connu en ce moment.",
  },
  moderate: {
    flag: "Drapeau jaune",
    title: "Prudence",
    hint: "Évitez de boire la tasse et rincez-vous en sortant.",
  },
  high: {
    flag: "Drapeau violet",
    title: "Eau à risque",
    hint: "Pollution probable : reportez si vous le pouvez, sinon pas de tête sous l’eau.",
  },
};
