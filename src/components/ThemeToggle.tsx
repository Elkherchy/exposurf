"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type Mode = "system" | "light" | "dark";
const ORDER: Mode[] = ["dark", "light", "system"];
const LABEL: Record<Mode, string> = { system: "Thème du système", light: "Thème clair", dark: "Thème sombre" };

function apply(mode: Mode) {
  const dark = mode === "dark" || (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(dark ? "dark" : "light");
  root.dataset.theme = dark ? "dark" : "light";
  root.style.colorScheme = dark ? "dark" : "light";
}

const listeners = new Set<() => void>();
const read = (defaultMode: Mode): Mode => (localStorage.getItem("theme") as Mode | null) ?? defaultMode;
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

/** Bascule sombre (par défaut) → clair → système, mémorisée dans le navigateur. */
export function ThemeToggle({ className = "", defaultMode = "dark" }: { className?: string; defaultMode?: Mode }) {
  const mode = useSyncExternalStore(subscribe, () => read(defaultMode), () => defaultMode);
  useEffect(() => {
    if (!localStorage.getItem("theme")) apply(defaultMode);
  }, [defaultMode]);
  const Icon = mode === "dark" ? Moon : mode === "light" ? Sun : Monitor;
  const next = ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length];

  return (
    <button
      type="button"
      onClick={() => {
        localStorage.setItem("theme", next);
        apply(next);
        listeners.forEach((l) => l());
      }}
      aria-label={`${LABEL[mode]}. Passer au ${LABEL[next].toLowerCase()}`}
      title={LABEL[mode]}
      className={`flex size-10 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:border-line-strong hover:text-ink ${className}`}
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  );
}
