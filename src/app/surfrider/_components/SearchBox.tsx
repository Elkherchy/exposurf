"use client";

import { useEffect, useRef } from "react";
import { Search } from "lucide-react";

/** Recherche de spot (⌘K / Ctrl+K) : ouvre la liste des sessions filtrée. */
export function SearchBox() {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form
      method="get"
      action="/surfrider/sessions"
      role="search"
      className="flex h-10 w-full max-w-md items-center gap-2.5 rounded-lg border border-d-line bg-d-surface px-3 transition-[border-color,box-shadow] focus-within:border-d-blue focus-within:bg-d-card focus-within:ring-3 focus-within:ring-d-blue/15"
    >
      <Search aria-hidden="true" className="size-4 shrink-0 text-d-subtle" />
      <label htmlFor="dash-search" className="sr-only">
        Rechercher un spot
      </label>
      <input
        ref={ref}
        id="dash-search"
        name="q"
        type="search"
        placeholder="Rechercher un spot…"
        className="h-full min-w-0 flex-1 bg-transparent text-sm text-d-ink outline-none placeholder:text-d-subtle"
      />
      <kbd className="hidden shrink-0 rounded-md border border-d-line bg-d-card px-1.5 py-0.5 font-sans text-[11px] text-d-muted sm:block">
        ⌘ K
      </kbd>
    </form>
  );
}
