import { describe, expect, it } from "vitest";
import type { ReportDoc, SessionDoc, SpotDoc } from "./domain";
import { buildOceanImpact, communityAlert, dueHealthCheck, isWinterStudy, parseVoiceLog, watchDemo } from "./ocean";

const now = new Date("2026-12-03T12:00:00Z");
function session(patch: Partial<SessionDoc> = {}): SessionDoc {
  return { _id: "session", userId: "user", spotId: "hossegor", activity: "surf", startedAt: new Date("2026-12-01T10:00:00Z"), endedAt: new Date("2026-12-01T12:00:00Z"), durationMin: 120, crowd: { swimmers: "0", riders: "6-20", fishingBoats: "0", leisureBoats: "0", sailBoats: "0" }, products: [], pollutions: [], swallowed: "none", conditions: { waveHeight: 1, wavePeriod: 10, seaTemperature: 15, windSpeed: 8, rain72h: 12, uv: 2 }, risk: { score: 40, level: "moderate" }, exposure: 2.8, symptoms: [], createdAt: now, ...patch };
}
const spots = [{ _id: "hossegor", name: "La Gravière", city: "Hossegor" }] as SpotDoc[];

describe("alertes communautaires", () => {
  const report = (userId: string | null, at = now, demo = false) => ({ _id: crypto.randomUUID(), spotId: "hossegor", userId, createdAt: at, types: ["plastic"], demo }) as ReportDoc;
  it("exige trois personnes identifiées distinctes dans les douze dernières heures", () => {
    expect(communityAlert([report("a"), report("a"), report("b"), report(null)], now)).toBeNull();
    expect(communityAlert([report("a"), report("b"), report("c")], now)?.contributors).toBe(3);
  });
  it("écarte la démo, les signalements expirés et ceux dans le futur", () => {
    expect(communityAlert([report("a"), report("b"), report("c", now, true), report("d", new Date(now.getTime() - 13 * 3600_000)), report("e", new Date(now.getTime() + 1))], now)).toBeNull();
  });
});

describe("suivi santé", () => {
  it("passe de 24 h à 48 h à la borne exacte", () => {
    const s = session();
    expect(dueHealthCheck([s], new Date(s.endedAt.getTime() + 23.99 * 3600_000))).toBeNull();
    expect(dueHealthCheck([s], new Date(s.endedAt.getTime() + 24 * 3600_000))?.day).toBe(1);
    expect(dueHealthCheck([s], now)?.day).toBe(2);
  });
  it("ne redemande pas une réponse ancienne à J+3 ni une session de montre simulée", () => {
    expect(dueHealthCheck([session({ symptoms: [{ day: 3, types: [], sawDoctor: false, at: now }] })], now)).toBeNull();
    expect(dueHealthCheck([session({ tracking: watchDemo(120) })], now)).toBeNull();
  });
});

describe("analyse hivernale et santé", () => {
  it("inclut octobre-avril sans assimiler mai à l’hiver", () => {
    expect(isWinterStudy(new Date("2026-04-30T10:00:00Z"))).toBe(true);
    expect(isWinterStudy(new Date("2026-05-01T10:00:00Z"))).toBe(false);
  });
  it("compte les non symptomatiques dans le dénominateur, ignore la pluie inconnue et les réponses tardives", () => {
    const one = session({ symptoms: [{ day: 1, types: ["ear"], sawDoctor: false, at: new Date("2026-12-02T12:00:00Z") }, { day: 2, types: ["ear"], sawDoctor: false, at: now }] });
    const two = session({ symptoms: [{ day: 1, types: [], sawDoctor: false, at: new Date("2026-12-02T12:00:00Z") }] });
    const unknown = session({ conditions: { ...one.conditions, rain72h: null }, symptoms: two.symptoms });
    const late = session({ symptoms: [{ day: 2, types: ["ear"], sawDoctor: false, at: new Date("2026-12-05T12:00:00Z") }] });
    const data = buildOceanImpact([one, two, unknown, late], [], spots, ["2026-12"]);
    expect(data.correlations[0].groups[0]).toMatchObject({ followed: 2, symptoms: 1 });
    expect(data.correlations[0].groups[3]).toMatchObject({ followed: 3, symptoms: 1 });
    expect(data.heatmap[0].cells[0].sessions).toBe(4);
    expect(buildOceanImpact([one], [], spots, ["2026-11"]).winterSessions).toBe(0);
  });
});

describe("dictée et montre", () => {
  it("préremplit les usages mais ne choisit pas un spot ambigu", () => {
    const log = parseVoiceLog("2 heures à Hossegor, foule modérée, crème solaire, bouteilles en plastique", [{ id: "a", label: "La Gravière, Hossegor" }, { id: "b", label: "La Nord, Hossegor" }]);
    expect(log).toMatchObject({ durationMin: 120, crowd: "6-20", products: ["sunscreen"], pollutions: ["plastic"], spotId: undefined });
    expect(parseVoiceLog("Sans crème solaire, pas de plastique", []).products).toEqual([]);
    expect(parseVoiceLog("Sans crème solaire, pas de plastique", []).pollutions).toEqual([]);
  });
  it("répartit exactement le temps simulé entre rame et glisse", () => {
    for (const seconds of [0, 70, 71, 89, 90, 180, 7200]) {
      const data = watchDemo(seconds);
      expect(data.paddleSeconds + data.ridingSeconds).toBe(seconds);
      expect(data.source).toBe("watch_demo");
    }
  });
});
