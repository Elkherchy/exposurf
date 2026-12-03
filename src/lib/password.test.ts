import { scryptSync } from "node:crypto";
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

  it("impose une longueur minimale de 15 caractères", () => {
    expect(passwordProblem("court")).toMatch(/15/);
    expect(passwordProblem("assez-long-ok")).not.toBeNull();
    expect(passwordProblem("une houle assez longue")).toBeNull();
    expect(passwordProblem("Houle-Basque-2026")).toBeNull();
  });
  it("conserve la vérification des hachages historiques", async () => {
    const old = scryptSync("Ancienne-Houle-2026".normalize("NFKC"), "ancien-sel", 64, { N: 16384, r: 8, p: 1 }).toString("hex");
    expect(await verifyPassword("Ancienne-Houle-2026", old, "ancien-sel")).toBe(true);
    expect(await verifyPassword("mauvais", old, "ancien-sel")).toBe(false);
  });
  it("refuse une phrase courante sans imposer de composition artificielle", () => {
    expect(passwordProblem("123456789012345")).toMatch(/courante/);
    expect(passwordProblem("les vagues portent nos rêves")).toBeNull();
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
