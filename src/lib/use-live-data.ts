"use client";

import { useEffect, useState } from "react";

/** Données API réelles, rafraîchies seulement lorsque l'écran est visible. */
export function useLiveData<T>(url: string, initialData: T | null = null, intervalMs = 60_000) {
  const [data, setData] = useState<T | null>(initialData);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;
    const read = async () => {
      if (document.hidden) return;
      controller?.abort();
      const request = new AbortController();
      controller = request;
      try {
        const response = await fetch(url, { cache: "no-store", signal: request.signal });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? "Données momentanément indisponibles");
        if (active) { setData(body as T); setUpdatedAt(new Date()); setError(null); }
      } catch (cause) {
        if (active && !request.signal.aborted) setError(cause instanceof Error ? cause.message : "Actualisation impossible");
      }
    };
    void read();
    const timer = intervalMs > 0 ? window.setInterval(() => void read(), intervalMs) : null;
    const refresh = () => void read();
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { active = false; controller?.abort(); if (timer) window.clearInterval(timer); window.removeEventListener("focus", refresh); window.removeEventListener("online", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, [url, intervalMs]);
  return { data, error, updatedAt };
}
