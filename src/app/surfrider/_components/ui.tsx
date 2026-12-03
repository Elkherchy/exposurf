import { DemoToggle } from "./DashActions";
import type { Quality, RiskLevelId } from "@/lib/domain";
import { LEVEL_COPY } from "@/lib/risk";

/* Briques de l'Espace Surfrider : surfaces neutres, bleu marine pour les titres, bleu pour les actions. */

export const dashPrimary =
  "group inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-d-blue px-4 text-sm font-medium text-white shadow-[0_1px_2px_#03257920] transition-colors hover:bg-[#3f5cc0]";
export const dashSecondary =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-d-line bg-d-card px-4 text-sm font-medium text-d-ink transition-colors hover:border-d-subtle";

export function PageTitle({
  title,
  subtitle,
  description,
  actions,
}: {
  title: string;
  subtitle?: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-6 md:mb-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[1.625rem] leading-tight font-semibold tracking-[-0.015em] text-d-navy">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-d-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {description && <p className="mt-5 max-w-[80ch] text-[15px] text-d-muted">{description}</p>}
    </header>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-[14px] border border-d-line bg-d-card shadow-[0_1px_2px_#18181b08] ${className}`}>{children}</section>
  );
}

export function PanelTitle({
  id,
  title,
  description,
  action,
}: {
  id?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 id={id} className="text-[17px] leading-snug font-semibold text-d-navy">
          {title}
        </h2>
        {description && <p className="mt-1.5 text-xs text-d-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export interface StatItem {
  label: string;
  value: string;
  note?: string;
}

/** Bande de chiffres clés : une seule carte, cellules séparées par des traits. */
export function StatStrip({ items }: { items: StatItem[] }) {
  const cols = items.length >= 6 ? "lg:grid-cols-6" : items.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4";
  return (
    <Card className="mb-6 overflow-hidden">
      <dl className={`grid grid-cols-2 gap-px bg-d-line sm:grid-cols-3 ${cols}`}>
        {items.map((item) => (
          <div key={item.label} className="bg-d-card px-4 py-4">
            <dt className="text-xs text-d-muted">{item.label}</dt>
            <dd className="mt-2 text-[1.375rem] leading-none font-semibold tracking-[-0.01em] text-d-ink tabular">{item.value}</dd>
            {item.note && <dd className="mt-2 text-xs text-d-muted">{item.note}</dd>}
          </div>
        ))}
      </dl>
    </Card>
  );
}

type Tone = "blue" | "neutral" | "warning" | "danger" | "success";

const TONES: Record<Tone, string> = {
  blue: "bg-d-blue-soft text-d-blue",
  neutral: "bg-d-surface text-d-muted",
  warning: "bg-[#fbf4e8] text-[#805c24] dark:bg-[#2a2213] dark:text-[#e8c27a]",
  danger: "bg-[#fff1ef] text-[#a23b35] dark:bg-[#2c1614] dark:text-[#f19a92]",
  success: "bg-[#ecf7f0] text-[#1f7a46] dark:bg-[#12261b] dark:text-[#7fd6a2]",
};

/** Statut à pastille carrée, comme les listes du back-office de référence. */
export function Badge({ tone = "blue", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex min-h-7 items-center gap-1.5 rounded-[5px] px-2.5 text-[13px] font-medium whitespace-nowrap before:size-1.5 before:shrink-0 before:rounded-[2px] before:bg-current ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

const LEVEL_TONE: Record<RiskLevelId, Tone> = { low: "success", moderate: "warning", high: "danger" };
export const LevelBadge = ({ level }: { level: RiskLevelId }) => <Badge tone={LEVEL_TONE[level]}>{LEVEL_COPY[level].title}</Badge>;

const QUALITY_TONE: Record<Quality, Tone> = {
  Excellent: "success",
  Bon: "blue",
  Suffisant: "warning",
  Insuffisant: "danger",
  "Non classé": "neutral",
};
export const QualityBadge = ({ quality }: { quality: Quality | null }) => (
  <Badge tone={quality ? QUALITY_TONE[quality] : "neutral"}>{quality ?? "Non classé"}</Badge>
);

export function DemoNotice({ demo, total, includeDemo }: { demo: number; total: number; includeDemo: boolean }) {
  if (!includeDemo || demo === 0) return null;
  return (
    <div role="note" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#ecd9b4] bg-[#fbf4e8] px-4 py-3 text-sm text-[#5f4519] dark:border-[#4a3a1c] dark:bg-[#211a0e] dark:text-[#e8c27a]">
      <p>
        {demo} des {total} sessions sont des données de démonstration générées pour la Nuit de l’Info : elles illustrent le
        tableau de bord et ne doivent pas servir à l’analyse.
      </p>
      <DemoToggle includeDemo={includeDemo} variant="link" />
    </div>
  );
}

/** Barres horizontales simples (une seule série) avec valeur à droite. */
export function Bars({
  items,
  max,
  format,
}: {
  items: { id: string; label: string; value: number }[];
  max: number;
  format: (v: number) => string;
}) {
  return (
    <ul className="flex flex-col gap-4">
      {items.map((s) => (
        <li key={s.id}>
          <div className="flex justify-between gap-4 text-sm">
            <span className="text-d-ink">{s.label}</span>
            <span className="text-d-muted tabular">{format(s.value)}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-d-surface" aria-hidden="true">
            <div className="h-full rounded-full bg-d-blue" style={{ width: `${Math.max(2, (s.value / Math.max(1e-9, max)) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function PageSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <div className="h-16 w-72 animate-pulse rounded-lg bg-d-surface" />
      <div className="h-24 animate-pulse rounded-[14px] bg-d-surface" />
      <div className="h-96 animate-pulse rounded-[14px] bg-d-surface" />
    </div>
  );
}
