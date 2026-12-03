/* Web Push uniquement : aucune page privée ni réponse API n'est mise en cache. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

function safeUrl(value) {
  try {
    const url = new URL(value || "/moi", self.location.origin);
    return url.origin === self.location.origin ? url.href : new URL("/moi", self.location.origin).href;
  } catch { return new URL("/moi", self.location.origin).href; }
}

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { /* Message illisible : notification générique. */ }
  event.waitUntil(self.registration.showNotification("Écume", {
    body: typeof data.body === "string" ? data.body : "Une mise à jour de votre session vous attend.",
    icon: "/icons/icon-192.png",
    badge: "/icons/badge.png",
    tag: typeof data.tag === "string" ? data.tag : "ecume-session",
    renotify: false,
    data: { url: safeUrl(data.url) },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = safeUrl(event.notification.data?.url);
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = windows.find((client) => new URL(client.url).origin === self.location.origin);
    if (existing && "navigate" in existing) { await existing.navigate(url); return existing.focus(); }
    return self.clients.openWindow(url);
  })());
});

self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil((async () => {
    const options = event.oldSubscription?.options;
    if (!options?.applicationServerKey) return;
    const subscription = event.newSubscription || await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: options.applicationServerKey });
    await fetch("/api/push", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(subscription.toJSON()) });
  })());
});
