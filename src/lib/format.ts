import { TIMEZONE } from "./forecast";

export const num = (value: number | null | undefined, digits = 1) =>
  value === null || value === undefined
    ? "–"
    : value.toLocaleString("fr-FR", { maximumFractionDigits: digits, minimumFractionDigits: 0 });

/** "2026-12-03T14:00" → "14h" */
export const hourOf = (localIso: string) => `${Number(localIso.slice(11, 13))}h`;

export function duration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`;
}

export const dayLabel = (date: Date) =>
  date.toLocaleDateString("fr-FR", { timeZone: TIMEZONE, weekday: "long", day: "numeric", month: "long" });

export const shortDay = (date: Date) =>
  date.toLocaleDateString("fr-FR", { timeZone: TIMEZONE, weekday: "short", day: "numeric", month: "short" });

export const clock = (date: Date) =>
  date.toLocaleTimeString("fr-FR", { timeZone: TIMEZONE, hour: "2-digit", minute: "2-digit" }).replace(":", "h");

export const percent = (value: number) =>
  value.toLocaleString("fr-FR", { style: "percent", maximumFractionDigits: 0 });
