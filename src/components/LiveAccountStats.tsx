"use client";

import { useLiveData } from "@/lib/use-live-data";
import { num } from "@/lib/format";

type Stats = { monthSessions: number; monthMinutes: number; monthExposure: number; weekStreak: number };
export function LiveAccountStats({ initial }: { initial: Stats }) {
  const { data, error } = useLiveData<{ stats: Stats }>("/api/me/overview", { stats: initial });
  const stats = data?.stats ?? initial;
  const hours = Math.floor(stats.monthMinutes / 60);
  const items = [
    { label: "Sessions", value: String(stats.monthSessions) },
    { label: "Dans l’eau", value: String(hours || stats.monthMinutes), unit: hours ? "h" : "min" },
    { label: "Exposition", value: num(stats.monthExposure), unit: "h-éq." },
    { label: "Semaines d’affilée", value: String(stats.weekStreak) },
  ];
  return <><dl className="panel grid grid-cols-2 gap-px overflow-hidden bg-line md:grid-cols-4">{items.map((item) => <div key={item.label} className="bg-card px-5 py-5"><dt className="text-sm text-ink-muted">{item.label}</dt><dd className="mt-2 font-display text-[2rem] leading-none font-medium tracking-display tabular text-ink">{item.value}{item.unit && <span className="ml-1 font-mono text-xs font-normal text-ink-muted">{item.unit}</span>}</dd></div>)}</dl>{error && <p role="status" className="mt-3 text-sm text-ink-muted">Les statistiques ne peuvent pas être actualisées pour le moment.</p>}</>;
}
