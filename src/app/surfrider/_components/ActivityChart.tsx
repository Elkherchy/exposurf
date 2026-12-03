"use client";

import { useId, useState } from "react";

interface Month {
  month: string; // "2026-03"
  inSeason: number;
  offSeason: number;
}

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const label = (key: string) => MONTHS.at(Number(key.slice(5, 7)) - 1) ?? key;
const inSeasonMonth = (key: string) => {
  const m = Number(key.slice(5, 7));
  return m >= 6 && m <= 9;
};

const W = 760;
const H = 250;
const PAD = { left: 34, right: 14, top: 18, bottom: 30 };

function niceMax(value: number) {
  if (value <= 4) return 4;
  const step = value <= 20 ? 5 : value <= 50 ? 10 : 20;
  return Math.ceil(value / step) * step;
}

/**
 * Sessions par mois : une courbe (une seule série, nommée par le titre du panneau),
 * la saison de surveillance officielle en bande grisée. Survol ou clavier pour le détail.
 */
export function ActivityChart({ months, partialLast = true }: { months: Month[]; partialLast?: boolean }) {
  const titleId = useId();
  const [active, setActive] = useState<number | null>(null);
  const totals = months.map((m) => m.inSeason + m.offSeason);
  const max = niceMax(Math.max(...totals));
  const ticks = [0, max / 4, max / 2, (3 * max) / 4, max];
  const step = (W - PAD.left - PAD.right) / Math.max(1, months.length - 1);
  const x = (i: number) => PAD.left + i * step;
  const y = (v: number) => PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom);
  // Le mois en cours est incomplet : son segment est en pointillés pour ne pas simuler une chute.
  const solidCount = partialLast && totals.length > 2 ? totals.length - 1 : totals.length;
  const line = totals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const solid = totals
    .slice(0, solidCount)
    .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`)
    .join("");
  const last = totals.length - 1;
  const area = `${line}L${x(months.length - 1)} ${H - PAD.bottom}L${x(0)} ${H - PAD.bottom}Z`;
  const gradientId = `${titleId}-area`;

  // Bandes de saison : mois consécutifs de juin à septembre.
  const bands: { from: number; to: number }[] = [];
  months.forEach((m, i) => {
    if (!inSeasonMonth(m.month)) return;
    const last = bands.at(-1);
    if (last && last.to === i - 1) last.to = i;
    else bands.push({ from: i, to: i });
  });

  const shown = active !== null ? months[active] : null;

  return (
    <figure className="m-0">
      <figcaption id={titleId} className="sr-only">
        Sessions par mois sur {months.length} mois. La bande grisée marque la saison de surveillance officielle, de juin à
        septembre. Le dernier mois est en cours.
      </figcaption>
      <div className="mb-2 flex min-h-5 flex-wrap items-center justify-between gap-2 text-xs text-d-muted">
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="h-3 w-5 rounded-[3px] bg-d-surface ring-1 ring-d-line" />
          Saison de surveillance (juin à sept.)
        </span>
        <span aria-live="polite" className="font-medium text-d-ink tabular">
          {shown
            ? `${label(shown.month)} ${shown.month.slice(0, 4)} : ${shown.inSeason + shown.offSeason} sessions`
            : ""}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full"
        role="img"
        aria-labelledby={titleId}
        onPointerLeave={() => setActive(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--d-blue)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--d-blue)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {bands.map((b) => (
          <rect
            key={b.from}
            x={x(b.from) - step / 2}
            y={PAD.top}
            width={(b.to - b.from + 1) * step}
            height={H - PAD.top - PAD.bottom}
            fill="var(--d-surface)"
          />
        ))}

        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--d-line)"
              strokeDasharray={t === 0 ? undefined : "4 4"}
            />
            <text x={PAD.left - 10} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--d-subtle)">
              {Math.round(t)}
            </text>
          </g>
        ))}

        <path d={area} fill={`url(#${gradientId})`} />
        <path d={solid} fill="none" stroke="var(--d-blue)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {solidCount < totals.length && (
          <>
            <path
              d={`M${x(last - 1)} ${y(totals[last - 1])}L${x(last)} ${y(totals[last])}`}
              fill="none"
              stroke="var(--d-blue)"
              strokeWidth="2"
              strokeDasharray="4 5"
              strokeLinecap="round"
            />
            <text x={x(last) - 6} y={y(totals[last]) - 10} textAnchor="end" fontSize="11" fill="var(--d-subtle)">
              mois en cours
            </text>
          </>
        )}

        {months.map((m, i) => (
          <g
            key={m.month}
            tabIndex={0}
            role="button"
            aria-label={`${label(m.month)} ${m.month.slice(0, 4)} : ${totals[i]} sessions`}
            onPointerEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            className="outline-none"
          >
            <rect x={x(i) - step / 2} y={PAD.top} width={step} height={H - PAD.top - PAD.bottom} fill="transparent" />
            {active === i && (
              <line x1={x(i)} x2={x(i)} y1={PAD.top} y2={H - PAD.bottom} stroke="var(--d-blue)" strokeOpacity="0.35" />
            )}
            <circle
              cx={x(i)}
              cy={y(totals[i])}
              r={active === i ? 5 : 3.5}
              fill="var(--d-card)"
              stroke="var(--d-blue)"
              strokeWidth="2"
            />
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--d-subtle)">
              {label(m.month)}
            </text>
          </g>
        ))}
      </svg>
      <table className="sr-only">
        <caption>Sessions par mois</caption>
        <tbody>
          {months.map((m, i) => (
            <tr key={m.month}>
              <th scope="row">
                {label(m.month)} {m.month.slice(0, 4)}
              </th>
              <td>{totals[i]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
