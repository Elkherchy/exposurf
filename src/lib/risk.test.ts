import { describe, expect, it } from "vitest";
import { computeRisk, exposure, levelOf, safetyAlerts } from "./risk";

describe("computeRisk", () => {
  it("donne un risque nul par temps sec sur une eau excellente", () => {
    const risk = computeRisk({ rain72h: 0, quality: "Excellent", recentReports: 0 });
    expect(risk).toEqual({ score: 0, level: "low", factors: [] });
  });

  it("ajoute 40 points au-delà de 10 mm de pluie en 72 h", () => {
    const risk = computeRisk({ rain72h: 18, quality: "Excellent", recentReports: 0 });
    expect(risk.score).toBe(40);
    expect(risk.level).toBe("moderate");
    expect(risk.factors[0].label).toBe("18 mm de pluie en 72 h");
  });

  it("ajoute 20 points entre 2 et 10 mm", () => {
    expect(computeRisk({ rain72h: 2, quality: null, recentReports: 0 }).score).toBe(20);
    expect(computeRisk({ rain72h: 9.9, quality: null, recentReports: 0 }).score).toBe(20);
    expect(computeRisk({ rain72h: 1.9, quality: null, recentReports: 0 }).score).toBe(0);
  });

  it("cumule pluie forte, eau insuffisante et signalements jusqu'au plafond de 100", () => {
    const risk = computeRisk({ rain72h: 25, quality: "Insuffisant", recentReports: 5 });
    expect(risk.score).toBe(100);
    expect(risk.level).toBe("high");
    expect(risk.factors.map((f) => f.points)).toEqual([40, 30, 30]);
  });

  it("plafonne les signalements à 30 points", () => {
    expect(computeRisk({ rain72h: null, quality: null, recentReports: 9 }).score).toBe(30);
  });

  it("ignore une pluie inconnue (API indisponible)", () => {
    expect(computeRisk({ rain72h: null, quality: "Bon", recentReports: 0 }).score).toBe(5);
  });
});

describe("levelOf", () => {
  it("applique les seuils 30 et 60", () => {
    expect(levelOf(29)).toBe("low");
    expect(levelOf(30)).toBe("moderate");
    expect(levelOf(59)).toBe("moderate");
    expect(levelOf(60)).toBe("high");
  });
});

describe("exposure", () => {
  it("pondère la durée par le risque", () => {
    expect(exposure(90, 0)).toBe(1.5);
    expect(exposure(90, 60)).toBe(2.4);
    expect(exposure(120, 100)).toBe(4);
  });
});

describe("safetyAlerts", () => {
  it("alerte sur les UV forts et l'eau froide", () => {
    const alerts = safetyAlerts({ uvMax: 7, seaTemperature: 11.4 });
    expect(alerts.map((a) => a.id)).toEqual(["uv", "cold"]);
  });

  it("reste silencieux sinon", () => {
    expect(safetyAlerts({ uvMax: 3, seaTemperature: 16 })).toEqual([]);
    expect(safetyAlerts({ uvMax: null, seaTemperature: null })).toEqual([]);
  });
});
