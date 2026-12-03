"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";

interface PushStatus {
  configured: boolean;
  publicKey: string | null;
  subscribed: boolean;
  devices: number;
  pending: number;
  worker: { active: boolean; lastSeenAt: string | null };
}
const registerWorker = () => navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
const supported = () => window.isSecureContext && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
async function hashEndpoint(endpoint: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function applicationKey(value: string): ArrayBuffer {
  const encoded = value.replace(/-/g, "+").replace(/_/g, "/");
  const decoded = atob(encoded + "=".repeat((4 - encoded.length % 4) % 4));
  return Uint8Array.from(decoded, (character) => character.charCodeAt(0)).buffer;
}

/** Le service worker reçoit les pushes même après la fermeture de cette page. */
export function SessionReminders() {
  useEffect(() => {
    localStorage.removeItem("es_reminders"); // Migration : aucune notification locale ne doit doubler un push.
    if ("serviceWorker" in navigator && window.isSecureContext) void registerWorker().catch(() => {});
  }, []);
  return null;
}

export function EnableReminders() {
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [device, setDevice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Vérification des notifications…");
  const [canSubscribe, setCanSubscribe] = useState(false);

  useEffect(() => {
    let active = true;
    const check = async () => {
      const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
      const standalone = window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
      if (ios && !standalone) { if (active) setMessage("Sur iPhone ou iPad, ajoutez Écume à l’écran d’accueil, puis ouvrez-la depuis cette icône pour activer les notifications."); return; }
      if (!supported()) { if (active) setMessage("Les notifications nécessitent HTTPS et un navigateur compatible Web Push."); return; }
      if (active) setCanSubscribe(true);
      try {
        const registration = await registerWorker();
        const subscription = await registration.pushManager.getSubscription();
        const id = subscription ? await hashEndpoint(subscription.endpoint) : null;
        const response = await fetch(`/api/push${id ? `?device=${id}` : ""}`, { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Vérification impossible");
        if (active) {
          setStatus(data as PushStatus); setDevice(id);
          setMessage(!data.configured ? "L’activation des notifications sera disponible lorsque le service sera configuré." : data.subscribed ? "Notifications activées sur cet appareil, même lorsque l’application est fermée." : "Recevez les rappels à 15 min, 24 h et 48 h, même après avoir fermé l’application.");
        }
      } catch (error) { if (active) setMessage(error instanceof Error ? error.message : "Notifications momentanément indisponibles"); }
    };
    void check();
    const timer = window.setInterval(() => { if (!document.hidden) void check(); }, 60_000);
    window.addEventListener("focus", check);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("focus", check); };
  }, []);

  async function enable() {
    if (busy || !status?.publicKey) return;
    setBusy(true);
    try {
      // Cette demande est déclenchée directement par le geste utilisateur, y compris sur Safari.
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setMessage("Notifications non autorisées. Vous pouvez les autoriser dans les réglages de ce site."); return; }
      const registration = await registerWorker();
      await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (subscription?.options.applicationServerKey) {
        const current = [...new Uint8Array(subscription.options.applicationServerKey)].join(",");
        const configured = [...new Uint8Array(applicationKey(status.publicKey))].join(",");
        if (current !== configured) { await subscription.unsubscribe(); subscription = null; }
      }
      subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: applicationKey(status.publicKey) });
      const response = await fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(subscription.toJSON()) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Abonnement non enregistré");
      setDevice(data.id); setStatus({ ...status, subscribed: true });
      setMessage("Notifications activées sur cet appareil. Les rappels sont enregistrés sur le serveur et arrivent même lorsque l’application est fermée.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Activation impossible. Réessayez dans un instant."); }
    finally { setBusy(false); }
  }

  async function disable() {
    if (!device || busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/push", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: device }) });
      if (!response.ok) throw new Error("Désactivation momentanément impossible");
      const registration = await navigator.serviceWorker.getRegistration("/");
      await (await registration?.pushManager.getSubscription())?.unsubscribe();
      setStatus((current) => current ? { ...current, subscribed: false } : current);
      setDevice(null); setMessage("Notifications désactivées sur cet appareil.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Désactivation impossible"); }
    finally { setBusy(false); }
  }

  return <div className="space-y-2">
    <button type="button" disabled={busy || !canSubscribe || !status?.configured} onClick={() => void (status?.subscribed ? disable() : enable())} className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-line-strong px-4 text-sm disabled:opacity-50">
      {status?.subscribed ? <BellOff aria-hidden="true" className="size-4" /> : <Bell aria-hidden="true" className="size-4" />}
      {busy ? "En cours…" : status?.subscribed ? "Désactiver les notifications sur cet appareil" : "Activer les notifications push"}
    </button>
    <p role="status" className="max-w-2xl text-sm text-ink-muted">{message}</p>
    {status?.subscribed && !status.worker.active && <p className="max-w-2xl text-sm text-ink-muted">Le service d’envoi est momentanément indisponible. Vos échéances restent sauvegardées.</p>}
  </div>;
}
