import { describe, expect, it } from "vitest";
import { hashPassword, newSessionToken, passwordProblem, tokenDigest, verifyPassword } from "./password";

describe("mots de passe", () => {
  it("vérifie le bon mot de passe et refuse les autres", async () => {
    const { hash, salt } = await hashPassword("Houle-Basque-2026");
    expect(await verifyPassword("Houle-Basque-2026", hash, salt)).toBe(true);
    expect(await verifyPassword("houle-basque-2026", hash, salt)).toBe(false);
    expect(await verifyPassword("", hash, salt)).toBe(false);
  });

  it("sale chaque hachage différemment", async () => {
    const a = await hashPassword("Houle-Basque-2026");
    const b = await hashPassword("Houle-Basque-2026");
    expect(a.salt).not.toBe(b.salt);
    expect(a.hash).not.toBe(b.hash);
  });

  it("impose une longueur minimale de 12 caractères", () => {
    expect(passwordProblem("court")).toMatch(/12/);
    expect(passwordProblem("assez-long-ok")).toBeNull();
  });
});

describe("jetons de session", () => {
  it("génère des jetons uniques et une empreinte stable", () => {
    const token = newSessionToken();
    expect(token).not.toBe(newSessionToken());
    expect(tokenDigest(token)).toBe(tokenDigest(token));
    expect(tokenDigest(token)).toHaveLength(64);
  });
});
