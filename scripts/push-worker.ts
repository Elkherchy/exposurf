import { writeFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
import { getClient } from "../src/lib/mongodb";
import { dispatchReminders, vapidConfiguration } from "../src/lib/push";

async function main() {
  if (!vapidConfiguration()) throw new Error("Configurer VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY et VAPID_SUBJECT avant de démarrer le worker");
  const controller = new AbortController();
  for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => controller.abort());
  const once = process.argv.includes("--once");
  const interval = 60_000;
  try {
    do {
      const startedAt = Date.now();
      try {
        const result = await dispatchReminders();
        writeFileSync("/tmp/ecume-push-heartbeat", new Date().toISOString(), { mode: 0o600 });
        console.log(JSON.stringify({ event: "push_tick", at: new Date().toISOString(), ...result }));
      } catch {
        // Ne pas journaliser une URI Atlas, une souscription ou une réponse de fournisseur.
        console.error(JSON.stringify({ event: "push_tick_failed", at: new Date().toISOString() }));
        if (once) process.exitCode = 1;
      }
      if (once || controller.signal.aborted) break;
      await setTimeout(Math.max(1000, interval - (Date.now() - startedAt)), undefined, { signal: controller.signal }).catch(() => {});
    } while (!controller.signal.aborted);
  } finally { await (await getClient()).close(); }
}

main().catch(() => { console.error("Worker non démarré : vérifier les variables VAPID et la connexion MongoDB Atlas."); process.exitCode = 1; });
