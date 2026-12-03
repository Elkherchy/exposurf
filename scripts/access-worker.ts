import { writeFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
import { getClient } from "../src/lib/mongodb";
import { processLifecycleDue } from "../src/lib/staff-lifecycle";

/** Separate process: real clock and real operational database only. No sandbox context. */
async function main() {
  const controller = new AbortController();
  for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => controller.abort());
  const once = process.argv.includes("--once");
  try {
    do {
      const start = Date.now();
      try {
        const result = await processLifecycleDue();
        writeFileSync("/tmp/ecume-access-heartbeat", new Date().toISOString(), { mode: 0o600 });
        console.log(JSON.stringify({ event: "access_tick", ...result }));
      } catch {
        console.error(JSON.stringify({ event: "access_tick_failed", at: new Date().toISOString() }));
        if (once) process.exitCode = 1;
      }
      if (once || controller.signal.aborted) break;
      await setTimeout(Math.max(1000, 60000 - (Date.now() - start)), undefined, { signal: controller.signal }).catch(() => {});
    } while (!controller.signal.aborted);
  } finally { await (await getClient()).close(); }
}
main().catch(() => { console.error("Traitement des comptes indisponible : vérifier la connexion et la configuration."); process.exitCode = 1; });
