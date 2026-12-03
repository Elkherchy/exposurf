"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays } from "lucide-react";

/** Période du graphique et des chiffres clés (6 ou 12 mois), gardée dans l'URL. */
export function PeriodSelect({ value }: { value: number }) {
  const router = useRouter();
  const params = useSearchParams();

  return (
    <label className="relative flex h-10 items-center gap-2 rounded-lg border border-d-line bg-d-card pr-3 pl-3 text-sm text-d-ink transition-colors focus-within:border-d-blue hover:border-d-subtle">
      <CalendarDays aria-hidden="true" className="size-4 text-d-muted" />
      <span className="sr-only">Période</span>
      <select
        value={value}
        onChange={(e) => {
          const next = new URLSearchParams(params);
          next.set("periode", e.target.value);
          router.push(`/surfrider?${next}`);
        }}
        className="appearance-none bg-transparent pr-5 outline-none"
      >
        <option value={6}>6 derniers mois</option>
        <option value={12}>12 derniers mois</option>
      </select>
      <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute right-2.5 size-4 text-d-muted">
        <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </label>
  );
}
