import { describe, expect, it } from "vitest";
import { accessAllowed, decisionStatus, departureDates } from "./lifecycle-policy";
describe("cycle de vie : gardes métier", () => {
  it("impose une reprise explicite avant de valider une pause", () => {
    expect(decisionStatus("reviewing", "pause")).toBe("paused");
    expect(() => decisionStatus("paused", "approve")).toThrow();
    expect(decisionStatus("paused", "resume")).toBe("requested");
  });
  it("interdit les transitions d’un compte actif ou refusé", () => {
    for (const status of ["active", "rejected", "suspended", "invited"] as const) {
      for (const action of ["approve", "reject", "wait", "pause", "resume"] as const) expect(() => decisionStatus(status, action)).toThrow();
    }
  });
  it("autorise les anciens comptes et coupe à l’instant exact, sans attendre le cron", () => {
    const at = new Date("2026-12-05T12:00:00Z");
    expect(accessAllowed({}, at)).toBe(true);
    expect(accessAllowed({ status: "active", departure: { leaveAt: at } }, new Date(at.getTime() - 1))).toBe(true);
    expect(accessAllowed({ status: "active", departure: { leaveAt: at } }, at)).toBe(false);
    expect(accessAllowed({ status: "suspended" }, at)).toBe(false);
    expect(accessAllowed({ status: "invited" }, at)).toBe(false);
  });
  it("sépare coupure et purge et motive la conservation longue", () => {
    const now = new Date("2026-12-01T00:00:00Z");
    const d = departureDates("2026-12-03T12:00:00Z", 30, "", now);
    expect(d.purgeAt.getTime() - d.leaveAt.getTime()).toBe(30 * 86400000);
    expect(() => departureDates("2026-12-03T12:00:00Z", 90, "court", now)).toThrow();
    expect(() => departureDates("invalid", 30, "", now)).toThrow();
    expect(() => departureDates("2025-01-01", 30, "", now)).toThrow();
  });
});
