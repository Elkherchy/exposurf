"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export const AUDIENCE_OPT_OUT = "es_audience_off";

// Une page vue = un envoi, même si l'effet est rejoué (mode strict de React, retour sur la même page).
let lastSent = "";

/** Compte la page vue (chemin seulement) ; rien n'est envoyé si la personne a refusé la mesure d'audience. */
export function Audience() {
  const path = usePathname();
  useEffect(() => {
    try {
      if (window.localStorage.getItem(AUDIENCE_OPT_OUT) === "1") return;
    } catch {
      return;
    }
    if (lastSent === path) return;
    lastSent = path;
    const body = JSON.stringify({ path });
    if (!navigator.sendBeacon?.("/api/audience", new Blob([body], { type: "application/json" }))) {
      void fetch("/api/audience", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    }
  }, [path]);
  return null;
}
