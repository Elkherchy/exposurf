import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

function serviceWorker() {
  const events = new Map<string, (event: unknown) => void>();
  const showNotification = vi.fn().mockResolvedValue(undefined);
  const openWindow = vi.fn().mockResolvedValue(undefined);
  const self = { addEventListener: (name: string, listener: (event: unknown) => void) => events.set(name, listener), location: { origin: "https://ecume.test" }, registration: { showNotification }, clients: { matchAll: vi.fn().mockResolvedValue([]), openWindow } };
  vm.runInNewContext(readFileSync("public/sw.js", "utf8"), { self, URL, fetch: vi.fn() });
  return { events, showNotification, openWindow };
}

describe("service worker sans page ouverte", () => {
  it("affiche le push sans window, DOM ou intervalle de page", async () => {
    const worker = serviceWorker();
    let waiting: Promise<unknown> | undefined;
    worker.events.get("push")!({ data: { json: () => ({ body: "Votre session vous attend", url: "/moi?session=id", tag: "job" }) }, waitUntil: (promise: Promise<unknown>) => { waiting = promise; } });
    await waiting;
    expect(worker.showNotification).toHaveBeenCalledWith("Écume", expect.objectContaining({ body: "Votre session vous attend", tag: "job", data: { url: "https://ecume.test/moi?session=id" } }));
    expect(worker.events.has("fetch")).toBe(false);
  });
  it("refuse de rediriger un clic de notification vers un site tiers", async () => {
    const worker = serviceWorker();
    let waiting: Promise<unknown> | undefined;
    worker.events.get("notificationclick")!({ notification: { close: vi.fn(), data: { url: "https://evil.test" } }, waitUntil: (promise: Promise<unknown>) => { waiting = promise; } });
    await waiting;
    expect(worker.openWindow).toHaveBeenCalledWith("https://ecume.test/moi");
  });
});
