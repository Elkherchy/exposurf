import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/**
 * Mots de passe du personnel Surfrider : scrypt + sel aléatoire, comparaison à temps constant.
 * Jetons de session : 32 octets aléatoires ; seule leur empreinte SHA-256 est stockée en base.
 */

const KEY_LENGTH = 64;
const LEGACY_COST = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const COST = { N: 65536, r: 8, p: 2, maxmem: 96 * 1024 * 1024 };

export const PASSWORD_MIN = 15;
export const PASSWORD_MAX = 128;

let running = 0;
const waiting: (() => void)[] = [];
async function derive(password: string, salt: string, legacy = false): Promise<Buffer> {
  // Bound concurrent memory-heavy jobs per server process.
  await new Promise<void>((resolve) => { if (running < 2) { running++; resolve(); } else waiting.push(resolve); });
  try { return await new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize(legacy ? "NFKC" : "NFC"), salt, KEY_LENGTH, legacy ? LEGACY_COST : COST, (error, key) => (error ? reject(error) : resolve(key))),
  ); } finally { const next = waiting.shift(); if (next) next(); else running--; }
}

export async function hashPassword(password: string): Promise<{ hash: string; salt: string }> {
  const salt = randomBytes(16).toString("hex");
  const hash = (await derive(password, salt)).toString("hex");
  return { hash: `scrypt-v2$${hash}`, salt };
}

export async function verifyPassword(password: string, hash: string, salt: string): Promise<boolean> {
  const legacy = !hash.startsWith("scrypt-v2$");
  const expected = Buffer.from(legacy ? hash : hash.slice(10), "hex");
  const actual = await derive(password, salt, legacy);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export const newSessionToken = () => randomBytes(32).toString("base64url");
export const tokenDigest = (token: string) => createHash("sha256").update(token).digest("hex");

export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `Au moins ${PASSWORD_MIN} caractères.`;
  if (password.length > PASSWORD_MAX) return `Au plus ${PASSWORD_MAX} caractères.`;
  const common = new Set(["passwordpassword", "123456789012345", "1234567890123456", "azertyuiopazerty", "motdepasse123456", "qwertyuiop123456"]);
  if (common.has(password.toLowerCase())) return "Cette phrase est trop courante. Choisissez-en une autre.";
  return null;
}
