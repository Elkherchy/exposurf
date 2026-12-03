"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

/** Période du graphique (6 ou 12 mois), gardée dans l'URL. */
export function PeriodSelect({ value }: { value: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  return (
    <div role="group" aria-label="Période du graphique" aria-busy={pending} className="dash-period">
      {[6, 12].map((months) => (
        <button key={months} type="button" aria-pressed={value === months} disabled={pending}
          onClick={() => {
            const next = new URLSearchParams(params);
            next.set("periode", String(months));
            startTransition(() => router.push(`/surfrider?${next}`));
          }}>{months} mois</button>
      ))}
    </div>
  );
}
