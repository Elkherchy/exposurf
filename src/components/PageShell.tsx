import Link from "next/link";
import { ChevronRight, Waves } from "lucide-react";
import { ContentCard } from "./InteriorContent";
import "@/app/interior.css";

/** Conteneur large : les sections occupent toute la largeur disponible. */
export function PageShell({ children, flush = false }: { children: React.ReactNode; flush?: boolean }) {
  return (
    <main id="main-content" className={`interior-page-shell ${flush ? "interior-page-shell-flush" : ""}`}>
      {children}
    </main>
  );
}

/** Les fiches de spots partagent le même en-tête que les autres pages internes. */
export function Banner({ title, subtitle }: { title: string; subtitle: string }) {
  return <PageHeader title={title} lead={subtitle} eyebrow="Conditions du spot" back={{ href: "/", label: "Tous les spots" }} />;
}

/** Mise en page « documentation » : barre latérale collante + sections pleine largeur. */
export function DocsLayout({ sidebar, children }: { sidebar: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="interior-docs-layout">
      <aside className="interior-docs-sidebar">{sidebar}</aside>
      <div className="interior-content-stack">{children}</div>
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
    <ContentCard id={id} title={title} description={description} actions={actions}>{children}</ContentCard>
  );
}

/** En-tête commun, lisible immédiatement, avec retour, titre, description et actions. */
export function PageHeader({
  title,
  lead,
  back = { href: "/", label: "Accueil" },
  actions,
  eyebrow = "Votre espace Écume",
  divider = true,
}: {
  title: string;
  lead?: React.ReactNode;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
  eyebrow?: string;
  divider?: boolean;
}) {
  return (
    <header className={`interior-page-header ${divider ? "" : "interior-page-header-plain"}`}>
      <nav aria-label="Fil d’Ariane" className="interior-breadcrumb">
        <ol>
          <li><Link href={back.href}>{back.label}</Link></li>
          <li aria-hidden="true"><ChevronRight /></li>
          <li aria-current="page">{title}</li>
        </ol>
      </nav>
      <div className="interior-hero">
        <div className="interior-hero-art" aria-hidden="true">
          <svg viewBox="0 0 560 300" fill="none" preserveAspectRatio="xMidYMid slice">
            {Array.from({ length: 7 }, (_, i) => (
              <path key={i} d={`M-40 ${110 + i * 27} C90 ${-15 + i * 27} 180 ${250 + i * 27} 320 ${105 + i * 27} S510 ${-20 + i * 27} 610 ${90 + i * 27}`} />
            ))}
          </svg>
        </div>
        <div className="interior-hero-copy">
          <p className="interior-hero-eyebrow"><Waves aria-hidden="true" />{eyebrow}</p>
          <h1>{title}</h1>
          {lead && <p className="interior-hero-lead">{lead}</p>}
        </div>
        {actions && <div className="interior-hero-actions">{actions}</div>}
      </div>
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
