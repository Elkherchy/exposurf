import { appendFileSync, chmodSync, existsSync, readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import * as webpush from "web-push";

// Les secrets sont écrits dans le fichier ignoré par Git, jamais dans la sortie du terminal.
const file = ".env.local";
if (existsSync(file)) process.loadEnvFile(file);
const original = existsSync(file) ? readFileSync(file, "utf8") : "";
const additions = [];
const hasPublic = Boolean(process.env.VAPID_PUBLIC_KEY);
const hasPrivate = Boolean(process.env.VAPID_PRIVATE_KEY);
if (hasPublic !== hasPrivate) throw new Error("Paire VAPID incomplète : rétablir la clé manquante sans régénérer les abonnements existants.");
if (!hasPublic) {
  const keys = webpush.generateVAPIDKeys();
  additions.push(`VAPID_PUBLIC_KEY=${keys.publicKey}`, `VAPID_PRIVATE_KEY=${keys.privateKey}`);
}
if (!process.env.VAPID_SUBJECT) {
  const email = process.env.SITE_CONTACT_EMAIL || process.env.SURFRIDER_ADMIN_EMAIL;
  const url = process.env.SITE_URL;
  const subject = email ? `mailto:${email}` : url && /^https:\/\/(?!localhost)/.test(url) ? url : null;
  if (!subject) throw new Error("Renseigner SITE_CONTACT_EMAIL ou VAPID_SUBJECT avec une adresse de contact avant de générer les clés.");
  if (/^\s|[\r\n]/.test(subject)) throw new Error("Contact VAPID invalide");
  additions.push(`VAPID_SUBJECT=${subject}`);
}
if (!process.env.PUSH_CRON_SECRET) additions.push(`PUSH_CRON_SECRET=${randomBytes(32).toString("base64url")}`);
if (additions.length) {
  appendFileSync(file, `${original.endsWith("\n") || !original ? "" : "\n"}\n# Web Push : secrets persistants (ne pas régénérer après abonnement)\n${additions.join("\n")}\n`, { mode: 0o600 });
  chmodSync(file, 0o600);
}
console.log(additions.length ? "Configuration Web Push enregistrée dans .env.local. Aucune clé affichée." : "Configuration Web Push déjà présente ; clés conservées.");
