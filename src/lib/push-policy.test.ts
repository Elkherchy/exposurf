import { describe, expect, it } from "vitest";
import { createECDH, randomBytes } from "node:crypto";
import * as webpush from "web-push";
import { isPushEndpoint, planReminders, pushSubscriptionInput, reminderAnswered, reminderMessage, retryDelay } from "./push-policy";

const endedAt = new Date("2026-12-03T23:50:00Z");
const input = { userId: "user", sessionId: "session", endedAt, consentHealth: true, simulated: false, needsForm: true };

describe("planification Web Push", () => {
  it("calcule les trois échéances depuis la sortie, y compris après minuit", () => {
    const jobs = planReminders(input, endedAt);
    expect(jobs.map((j) => [j.kind, j.dueAt.toISOString()])).toEqual([
      ["session_15m", "2026-12-04T00:05:00.000Z"],
      ["health_24h", "2026-12-04T23:50:00.000Z"],
      ["health_48h", "2026-12-05T23:50:00.000Z"],
    ]);
    expect(planReminders(input, new Date(endedAt.getTime() + 1000)).map((j) => j._id)).toEqual(jobs.map((j) => j._id));
  });
  it("respecte le consentement et exclut la montre simulée", () => {
    expect(planReminders({ ...input, consentHealth: false }, endedAt).map((j) => j.kind)).toEqual(["session_15m"]);
    expect(planReminders({ ...input, simulated: true }, endedAt)).toEqual([]);
    expect(planReminders({ ...input, needsForm: false }, endedAt)).toHaveLength(2);
  });
  it("ne délivre pas un suivi 24 h devenu périmé à 48 h", () => {
    expect(planReminders(input, new Date(endedAt.getTime() + 48 * 3600_000)).map((j) => j.kind)).toEqual(["health_48h"]);
    expect(planReminders(input, new Date(endedAt.getTime() + 7 * 86400_000))).toEqual([]);
  });
  it("reconnaît les anciennes réponses J+3 et garde les symptômes hors de la notification", () => {
    expect(reminderAnswered("health_48h", [3])).toBe(true);
    expect(reminderAnswered("health_24h", [2])).toBe(false);
    expect(reminderMessage("health_24h", "id", true).url).toBe("/moi?session=id");
    expect(reminderMessage("health_24h", "id", false).url).toBe("/session/fiche?session=id");
    expect(reminderMessage("health_24h", "id", true).body).not.toMatch(/otite|gastro|peau|symptôme/i);
  });
  it("borne les nouvelles tentatives sans décaler la date de référence", () => {
    expect(retryDelay(1)).toBe(60_000);
    expect(retryDelay(100)).toBe(3600_000);
  });
});

describe("abonnements Web Push", () => {
  it("chiffre et signe une vraie requête Web Push sans l’envoyer", () => {
    const vapid = webpush.generateVAPIDKeys();
    const curve = createECDH("prime256v1"); curve.generateKeys();
    const payload = JSON.stringify({ title: "Écume", body: "Votre session vous attend" });
    const request = webpush.generateRequestDetails({ endpoint: "https://fcm.googleapis.com/wp/test", keys: { p256dh: curve.getPublicKey().toString("base64url"), auth: randomBytes(16).toString("base64url") } }, payload, { vapidDetails: { ...vapid, subject: "mailto:test@ecume.test" }, TTL: 60 });
    expect(request.method).toBe("POST");
    expect(request.headers.Authorization).toMatch(/^vapid /);
    expect(request.body?.toString()).not.toContain("Votre session vous attend");
    expect(request.body?.length).toBeGreaterThan(payload.length);
  });
  it("accepte uniquement les services des navigateurs avec HTTPS", () => {
    expect(isPushEndpoint("https://fcm.googleapis.com/wp/token")).toBe(true);
    expect(isPushEndpoint("https://web.push.apple.com/token")).toBe(true);
    expect(isPushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/token")).toBe(true);
    for (const endpoint of ["http://127.0.0.1/x", "https://127.0.0.1/x", "https://fcm.googleapis.com.evil.test/x", "https://fcm.googleapis.com:8443/x", "https://name:password@fcm.googleapis.com/x", "https://fcm.googleapis.com/x#fragment"]) expect(isPushEndpoint(endpoint)).toBe(false);
  });
  it("refuse les clés tronquées avant tout appel réseau", () => {
    expect(pushSubscriptionInput.safeParse({ endpoint: "https://fcm.googleapis.com/wp/test", keys: { p256dh: "abc", auth: "abc" } }).success).toBe(false);
  });
});
