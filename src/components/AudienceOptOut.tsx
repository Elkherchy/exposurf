"use client";

import { useSyncExternalStore } from "react";
import { AUDIENCE_OPT_OUT } from "./Audience";

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const read = () => {
  try {
    return window.localStorage.getItem(AUDIENCE_OPT_OUT) !== "1";
  } catch {
    return true;
  }
};

/** Droit d'opposition à la mesure d'audience : le choix reste sur cet appareil. */
export function AudienceOptOut() {
  const counted = useSyncExternalStore(subscribe, read, () => true);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-sm text-ink" role="status">
        {counted ? "Vos visites sont comptées." : "Vos visites ne sont plus comptées sur cet appareil."}
      </p>
      <button
        type="button"
        aria-pressed={!counted}
        onClick={() => {
          if (counted) window.localStorage.setItem(AUDIENCE_OPT_OUT, "1");
          else window.localStorage.removeItem(AUDIENCE_OPT_OUT);
          listeners.forEach((l) => l());
        }}
        className="inline-flex h-10 items-center rounded-lg border border-line-strong px-4 text-sm font-medium text-ink transition-colors hover:border-ink/45"
      >
        {counted ? "Ne plus compter mes visites" : "Compter à nouveau mes visites"}
      </button>
    </div>
  );
}
