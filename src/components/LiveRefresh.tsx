"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

/** Les vues rendues côté serveur relisent la même couche de données que les API. */
export function LiveRefresh() {
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (!path || /\/session(?:\/|$)|\/bienvenue|\/signaler|\/connexion|\/compte|\/equipe/.test(path)) return;
    const refresh = () => { if (!document.hidden && navigator.onLine) router.refresh(); };
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); window.removeEventListener("online", refresh); };
  }, [path, router]);
  return null;
}
