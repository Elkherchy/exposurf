import type { RiskLevelId } from "@/lib/domain";
import { LEVEL_COPY } from "@/lib/risk";

export const FLAG_COLOR: Record<RiskLevelId, string> = {
  low: "var(--color-flag-vert)",
  moderate: "var(--color-flag-jaune)",
  high: "var(--color-flag-violet)",
};

/** Drapeau de plage à queue d'aronde. Toujours accompagné d'un texte : jamais la couleur seule. */
export function FlagMark({ level, size = 20, outline = false }: { level: RiskLevelId; size?: number; outline?: boolean }) {
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 20 24" aria-hidden="true" className="shrink-0">
      <path d="M3.5 2v20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M4.5 3h12.5l-3 4.25 3 4.25H4.5z"
        fill={FLAG_COLOR[level]}
        stroke={outline ? "white" : "none"}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FlagLabel({ level, className = "" }: { level: RiskLevelId; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold ${className}`}>
      <FlagMark level={level} size={16} />
      {LEVEL_COPY[level].title}
    </span>
  );
}
