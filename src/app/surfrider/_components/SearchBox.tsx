"use client";

import { useEffect, useId, useRef } from "react";
import { Search } from "lucide-react";

/** Recherche de spot (⌘K / Ctrl+K) : ouvre la liste des sessions filtrée. */
export function SearchBox({ compact = false, onExpand }: { compact?: boolean; onExpand?: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const compactRef = useRef<HTMLButtonElement>(null);
  const focusOnExpand = useRef(false);
  const id = useId();

  useEffect(() => {
    if (!compact && focusOnExpand.current) {
      ref.current?.focus();
      focusOnExpand.current = false;
    }
  }, [compact]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        const target = compact ? compactRef.current : ref.current;
        if (!target?.getClientRects().length) return;
        e.preventDefault();
        if (compact) {
          focusOnExpand.current = true;
          onExpand?.();
        } else {
          ref.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [compact, onExpand]);

  if (compact) {
    return (
      <button ref={compactRef} type="button" className="dash-rail-search" aria-label="Rechercher un spot" title="Rechercher un spot (⌘K / Ctrl+K)"
        onClick={() => { focusOnExpand.current = true; onExpand?.(); }}>
        <Search aria-hidden="true" className="size-[19px]" strokeWidth={1.65} />
      </button>
    );
  }

  return (
    <form
      method="get"
      action="/surfrider/sessions"
      role="search"
      className="dash-search flex h-10 w-full items-center gap-2.5 rounded-xl border border-d-line bg-d-card px-3 transition-[border-color,box-shadow] focus-within:border-d-blue focus-within:ring-3 focus-within:ring-d-blue/15"
    >
      <button type="submit" aria-label="Rechercher un spot" className="shrink-0 text-d-muted"><Search aria-hidden="true" className="size-[17px]" /></button>
      <label htmlFor={id} className="sr-only">
        Rechercher un spot
      </label>
      <input
        ref={ref}
        id={id}
        name="q"
        type="search"
        placeholder="Rechercher un spot…"
        className="h-full min-w-0 flex-1 bg-transparent text-sm text-d-ink outline-none placeholder:text-d-subtle"
      />
      <kbd className="shrink-0 rounded-md bg-d-surface px-1.5 py-0.5 font-sans text-[10px] text-d-muted">
        ⌘K
      </kbd>
    </form>
  );
}
