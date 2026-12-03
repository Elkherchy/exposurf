import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { HeroTitle, Reveal } from "./Motion";

/** Conteneur large : les sections occupent toute la largeur disponible. */
export function PageShell({ children, flush = false }: { children: React.ReactNode; flush?: boolean }) {
  return (
    <main id="main-content" className={`ocean-container w-full pb-24 md:pb-20 ${flush ? "pt-0" : "pt-8 md:pt-12"}`}>
      {children}
    </main>
  );
}

/** Bandeau pleine largeur sous la navigation : pictogramme, titre léger, sous-titre. */
export function Banner({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <section className="ocean-page-banner relative isolate overflow-hidden text-on-stage">
      <svg
        aria-hidden="true"
        className="absolute inset-0 -z-10 h-full w-full opacity-[0.14]"
        preserveAspectRatio="none"
        viewBox="0 0 1440 240"
      >
        {Array.from({ length: 9 }, (_, i) => (
          <path
            key={i}
            d={`M0 ${40 + i * 24} C 180 ${20 + i * 24}, 360 ${60 + i * 24}, 540 ${40 + i * 24} S 900 ${20 + i * 24}, 1080 ${40 + i * 24} S 1320 ${60 + i * 24}, 1440 ${40 + i * 24}`}
            fill="none"
            stroke="white"
            strokeWidth="1"
          />
        ))}
      </svg>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-full bg-[radial-gradient(60%_80%_at_50%_0%,hsl(211_64%_45%/0.35),transparent)]"
      />
      <div className="ocean-container relative flex flex-col items-start py-10 md:py-14">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="mb-1 size-7 text-blue-300">
          <path
            d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M7 9.5C7 6.5 9.5 4 12.5 4c2 0 3.6 1 4.5 2.6-2.6-.3-4.5 1.3-4.5 3.9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <HeroTitle
          text={title}
          className="mt-4 font-display text-[2.5rem] leading-[1.05] font-medium tracking-[-0.045em] md:text-[4rem]"
        />
        <Reveal as="p" base={300} className="mt-3 text-base text-on-stage-muted">
          {subtitle}
        </Reveal>
      </div>
    </section>
  );
}

/** Mise en page « documentation » : barre latérale collante + sections pleine largeur. */
export function DocsLayout({ sidebar, children }: { sidebar: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
      <aside className="ocean-spot-sidebar min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">{sidebar}</aside>
      <div className="flex min-w-0 flex-col gap-14">{children}</div>
    </div>
  );
}

export function DocSection({
  id,
  title,
  description,
  actions,
  children,
}: {
  id: string;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="w-full scroll-mt-24">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="font-display text-[1.375rem] leading-tight font-medium tracking-[-0.025em] text-ink md:text-[1.5rem]">
            {title}
          </h2>
          {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/**
 * En-tête de page compact : titre dont les mots montent, chapô, lien de retour, actions à droite.
 */
export function PageHeader({
  title,
  lead,
  back,
  actions,
  divider = true,
}: {
  title: string;
  lead?: React.ReactNode;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
  divider?: boolean;
}) {
  return (
    <header
      className={`mb-8 flex flex-col gap-4 md:mb-10 md:flex-row md:items-end md:justify-between ${
        divider ? "border-b border-line pb-6 md:pb-8" : ""
      }`}
    >
      <div className="min-w-0 max-w-3xl">
        {back && (
          <Link
            href={back.href}
            className="group mb-3 inline-flex h-9 items-center gap-1.5 rounded-lg pr-2 text-sm text-ink-muted transition-colors hover:text-ink"
          >
            <ArrowLeft aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
            {back.label}
          </Link>
        )}
        <HeroTitle
          text={title}
          className="font-display text-[1.75rem] leading-[1.1] font-medium tracking-[-0.025em] text-balance md:text-[2.25rem]"
        />
        {lead && (
          <Reveal as="p" base={300} className="mt-2 max-w-[70ch] text-sm leading-relaxed text-ink-muted md:text-base">
            {lead}
          </Reveal>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function SectionHeader({
  id,
  title,
  description,
  action,
  className = "",
}: {
  id?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`mb-4 flex items-end justify-between gap-4 ${className}`}>
      <div className="min-w-0">
        <h2 id={id} className="font-display text-[1.375rem] leading-tight font-normal tracking-[-0.015em] text-ink md:text-[1.5rem]">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Bouton d'action principal, inversé : encre sur fond clair, clair sur fond sombre. */
export const primaryButton =
  "group inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-opacity hover:opacity-90";
export const secondaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-strong px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-primary-ink";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-2xl bg-ink/[0.06] ${className}`} />;
}
