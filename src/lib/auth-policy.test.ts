import { afterEach, describe, expect, it, vi } from "vitest";
import { readAuthBody } from "./auth-guard";
import { bearerToken, sameOriginMutation, trustedAuthOrigin } from "./auth-policy";
afterEach(() => vi.unstubAllEnvs());
describe("origines d’authentification", () => {
  it("rejette une origine hostile et une origine absente", () => {
    vi.stubEnv("NODE_ENV", "test"); vi.stubEnv("AUTH_ORIGIN", "http://localhost:3000");
    expect(sameOriginMutation(new Request("http://localhost:3000/api/x", { headers: { origin: "https://evil.invalid" } }))).toBe(false);
    expect(sameOriginMutation(new Request("http://localhost:3000/api/x"))).toBe(false);
    expect(sameOriginMutation(new Request("http://localhost:3000/api/x", { headers: { origin: "http://localhost:3000" } }))).toBe(true);
  });
  it("accepte les routes locales sans configuration de production", () => {
    vi.stubEnv("NODE_ENV", "test"); vi.stubEnv("AUTH_ORIGIN", "");
    expect(trustedAuthOrigin(new Request("http://localhost:3000/api/acces/request"))).toBe("http://localhost:3000");
  });
  it("ne fait pas confiance au Host en production", () => {
    vi.stubEnv("NODE_ENV", "production"); vi.stubEnv("AUTH_ORIGIN", "");
    expect(() => trustedAuthOrigin(new Request("https://attacker.invalid"))).toThrow();
    vi.stubEnv("AUTH_ORIGIN", "https://ecume.example");
    expect(trustedAuthOrigin(new Request("https://attacker.invalid"))).toBe("https://ecume.example");
    vi.stubEnv("AUTH_ORIGIN", "http://ecume.example"); expect(() => trustedAuthOrigin(new Request("https://ecume.example"))).toThrow();
  });
  it("n’accepte qu’un secret de suivi au format attendu", () => {
    expect(bearerToken(new Request("http://localhost", { headers: { authorization: `Bearer ${"a".repeat(43)}` } }))).toHaveLength(43);
    expect(bearerToken(new Request("http://localhost", { headers: { authorization: "Bearer petit" } }))).toBeNull();
  });
});

describe("taille et forme des formulaires", () => {
  it("refuse un JSON trop volumineux avant le traitement métier", async () => {
    const request = new Request("http://localhost", { method: "POST", body: JSON.stringify({ text: "x".repeat(70000) }) });
    await expect(readAuthBody(request)).rejects.toMatchObject({ status: 413 });
  });
  it("refuse un tableau ou un JSON invalide", async () => {
    await expect(readAuthBody(new Request("http://localhost", { method: "POST", body: "[]" }))).rejects.toMatchObject({ status: 422 });
    await expect(readAuthBody(new Request("http://localhost", { method: "POST", body: "{" }))).rejects.toMatchObject({ status: 422 });
  });
});
