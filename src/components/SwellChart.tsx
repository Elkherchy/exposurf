"use client";

import { useId, useState } from "react";
import type { HourPoint } from "@/lib/forecast";
import { hourOf, num } from "@/lib/format";

/**
 * Houle des 24 prochaines heures. Une seule série : pas de légende, le titre de section la nomme.
 * « stage » : sur panneau sombre. « canvas » : pleine largeur avec axes, sur fond de page.
 * Survol, toucher ou flèches du clavier pour lire chaque heure ; tableau pour les lecteurs d'écran.
 */
export function SwellChart({ points, tone = "stage" }: { points: HourPoint[]; tone?: "stage" | "canvas" | "canvas-compact" }) {
  const titleId = useId();
  const data = points.filter((p): p is { time: string; value: number } => p.value !== null);
  const [active, setActive] = useState<number | null>(null);
  if (data.length < 2) return null;

  const wide = tone !== "stage"; // fond de page : axes et couleurs du thème
  const compact = tone === "canvas-compact"; // petit écran : moins de graduations, texte lisible
  const W = compact ? 360 : wide ? 960 : 320;
  const H = compact ? 200 : wide ? 260 : 112;
  const PAD = compact
    ? { left: 6, right: 30, top: 26, bottom: 24 }
    : wide
      ? { left: 8, right: 44, top: 28, bottom: 28 }
      : { left: 10, right: 10, top: 26, bottom: 22 };
  const ink = wide ? "var(--color-ink)" : "white";
  const muted = wide ? "var(--color-ink-muted)" : "rgba(255,255,255,0.65)";
  const line = wide ? "var(--color-primary)" : "white";
  const grid = wide ? "var(--color-line)" : "rgba(255,255,255,0.18)";

  const peakValue = Math.max(...data.map((p) => p.value));
  const step = peakValue > 2 ? 1 : 0.5;
  const max = Math.max(step * 2, Math.ceil((peakValue * 1.15) / step) * step);
  const yTicks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step);
  const x = (i: number) => PAD.left + (i / (data.length - 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom);
  const path = data.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join("");
  const area = `${path}L${x(data.length - 1)} ${H - PAD.bottom}L${x(0)} ${H - PAD.bottom}Z`;
  const peak = data.reduce((best, p, i) => (p.value > data[best].value ? i : best), 0);
  const xTicks = (wide && !compact ? [0, 3, 6, 9, 12, 15, 18, 21] : [0, 6, 12, 18]).filter((i) => i < data.length);
  const shown = active ?? peak;
  const label = active === null ? `${num(data[peak].value)} m à ${hourOf(data[peak].time)}` : `${hourOf(data[active].time)} : ${num(data[active].value)} m`;

  const pick = (clientX: number, rect: DOMRect) => {
    const ratio = (clientX - rect.left) / rect.width;
    const i = Math.round(((ratio * W - PAD.left) / (W - PAD.left - PAD.right)) * (data.length - 1));
    setActive(Math.max(0, Math.min(data.length - 1, i)));
  };

  return (
    <figure className="m-0">
      <figcaption id={titleId} className="sr-only">
        Hauteur de houle prévue sur 24 heures, maximum {num(data[peak].value)} mètres à {hourOf(data[peak].time)}.
      </figcaption>
      {wide && <div className="spot-chart-readout" aria-live="polite"><span>{active === null ? "Maximum prévu" : "Houle sélectionnée"}</span><strong>{num(data[shown].value)} m</strong><time dateTime={data[shown].time}>{hourOf(data[shown].time)}</time></div>}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full touch-none select-none outline-none"
        role="img"
        aria-labelledby={titleId}
        tabIndex={0}
        onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerDown={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") setActive((i) => Math.min(data.length - 1, (i ?? -1) + 1));
          if (e.key === "ArrowLeft") setActive((i) => Math.max(0, (i ?? 1) - 1));
        }}
      >
        {wide &&
          yTicks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke={grid} />
              <text x={W - PAD.right + 6} y={y(t) + 4} fontSize={compact ? 10 : 11} fill={muted} className="font-mono">
                {num(t)}
              </text>
            </g>
          ))}
        {!wide && <line x1={PAD.left} x2={W - PAD.right} y1={H - PAD.bottom} y2={H - PAD.bottom} stroke={grid} />}
        <path d={area} fill={line} fillOpacity={wide ? 0.08 : 0.06} />
        <path d={path} fill="none" stroke={line} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

        {xTicks.map((i) => (
          <text
            key={i}
            x={x(i)}
            y={H - 8}
            fontSize={wide && !compact ? 11 : 10}
            fill={muted}
            textAnchor={i === 0 ? "start" : "middle"}
          >
            {i === 0 ? "maintenant" : hourOf(data[i].time)}
          </text>
        ))}

        {active !== null && (
          <line x1={x(active)} x2={x(active)} y1={PAD.top - 6} y2={H - PAD.bottom} stroke={muted} strokeOpacity="0.6" />
        )}
        <circle
          cx={x(shown)}
          cy={y(data[shown].value)}
          r="4.5"
          fill={wide ? "var(--color-card)" : "white"}
          stroke={wide ? line : "var(--color-stage)"}
          strokeWidth="2"
        />
        <text
          x={Math.min(Math.max(x(shown), 60), W - PAD.right - 60)}
          y={Math.max(14, y(data[shown].value) - 12)}
          fontSize={wide ? 12 : 11}
          fontWeight="600"
          fill={ink}
          textAnchor="middle"
        >
          {label}
        </text>
      </svg>
      <table className="sr-only">
        <caption>Houle heure par heure</caption>
        <tbody>
          {data.map((p) => (
            <tr key={p.time}>
              <th scope="row">{hourOf(p.time)}</th>
              <td>{num(p.value)} m</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
