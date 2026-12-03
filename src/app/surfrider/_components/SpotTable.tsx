"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, SlidersHorizontal } from "lucide-react";
import type { Quality } from "@/lib/domain";
import { QualityBadge } from "./ui";

export interface SpotRow {
  id: string;
  name: string;
  city: string;
  quality: Quality | null;
  sessions: number;
  hours: number;
  offSeasonShare: number;
  meanRisk: number;
  followedUp: number;
  withSymptoms: number;
  reports: number;
}

const pct = (v: number) => v.toLocaleString("fr-FR", { style: "percent", maximumFractionDigits: 0 });
const QUALITIES: (Quality | "all")[] = ["all", "Excellent", "Bon", "Suffisant", "Insuffisant"];

/** Tableau des spots : recherche (touche « / ») et filtre par classement officiel. */
export function SpotTable({ rows }: { rows: SpotRow[] }) {
  const [q, setQ] = useState("");
  const [quality, setQuality] = useState<Quality | "all">("all");
  const [showFilters, setShowFilters] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!term || r.name.toLowerCase().includes(term) || r.city.toLowerCase().includes(term)) &&
        (quality === "all" || r.quality === quality),
    );
  }, [rows, q, quality]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <label className="flex h-10 w-full max-w-sm items-center gap-2.5 rounded-lg border border-d-line bg-d-card px-3 transition-[border-color,box-shadow] focus-within:border-d-blue focus-within:ring-3 focus-within:ring-d-blue/15">
          <Search aria-hidden="true" className="size-4 text-d-subtle" />
          <span className="sr-only">Rechercher un spot</span>
          <input
            ref={ref}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher…"
            className="h-full min-w-0 flex-1 bg-transparent text-sm text-d-ink outline-none placeholder:text-d-subtle"
          />
          <kbd className="rounded-md border border-d-line px-1.5 text-[11px] text-d-muted">/</kbd>
        </label>
        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          aria-expanded={showFilters}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-d-line bg-d-card px-3.5 text-sm font-medium text-d-ink transition-colors hover:border-d-subtle"
        >
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          Filtres
          {quality !== "all" && <span className="rounded-full bg-d-blue px-1.5 text-[11px] text-white">1</span>}
        </button>
      </div>

      {showFilters && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-d-line bg-d-surface p-3">
          <span className="mr-1 text-xs text-d-muted">Classement officiel</span>
          {QUALITIES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setQuality(value)}
              aria-pressed={quality === value}
              className={`h-8 rounded-md border px-3 text-[13px] transition-colors ${
                quality === value ? "border-d-blue bg-d-blue-soft text-d-blue" : "border-d-line bg-d-card text-d-ink hover:border-d-subtle"
              }`}
            >
              {value === "all" ? "Tous" : value}
            </button>
          ))}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-d-line">
        <table className="w-full min-w-[56rem] text-left text-sm">
          <thead className="bg-d-surface text-[13px] text-d-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Spot</th>
              <th scope="col" className="px-4 py-3 font-medium">Classement</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Sessions</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Heures</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Hors saison</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Risque moyen</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Symptômes</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Signalements</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-d-line tabular">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-d-muted">
                  Aucun spot ne correspond à la recherche.
                </td>
              </tr>
            ) : (
              visible.map((r) => (
                <tr key={r.id} className="bg-d-card transition-colors hover:bg-d-surface/60">
                  <th scope="row" className="px-4 py-3 font-medium text-d-ink">
                    {r.name}
                    <span className="block text-xs font-normal text-d-muted">{r.city}</span>
                  </th>
                  <td className="px-4 py-3">
                    <QualityBadge quality={r.quality} />
                  </td>
                  <td className="px-4 py-3 text-right">{r.sessions}</td>
                  <td className="px-4 py-3 text-right">{Math.round(r.hours)}</td>
                  <td className="px-4 py-3 text-right">{pct(r.offSeasonShare)}</td>
                  <td className="px-4 py-3 text-right">{r.meanRisk}/100</td>
                  <td className="px-4 py-3 text-right">
                    {r.followedUp ? (
                      <>
                        {pct(r.withSymptoms / r.followedUp)}
                        <span className="ml-1 text-xs text-d-muted">
                          {r.withSymptoms}/{r.followedUp}
                        </span>
                      </>
                    ) : (
                      "–"
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">{r.reports}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/surfrider/sessions?spot=${r.id}`}
                      aria-label={`Sessions à ${r.name}`}
                      className="inline-flex size-9 items-center justify-center rounded-full bg-d-blue-soft text-d-blue transition-colors hover:bg-d-blue hover:text-white"
                    >
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-d-muted">
        {visible.length} spot{visible.length > 1 ? "s" : ""} sur {rows.length}
      </p>
    </div>
  );
}
