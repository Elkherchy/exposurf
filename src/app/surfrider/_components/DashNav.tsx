"use client";

import { Suspense, useId, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Drawer } from "@heroui/react";
import {
  BarChart3, BookOpen, Building2, ChevronDown, ChevronRight, ChevronsUpDown,
  Download, Globe, HeartPulse, House, MapIcon, MapPin, Megaphone,
  Menu, PanelLeft, Settings2, UserCog, Users, Waves, X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { StaffRole } from "@/lib/staff";
import { LogoutButton } from "./DashActions";
import { SearchBox } from "./SearchBox";

type Account = { name: string; email: string; role: StaffRole };
const ROLE_LABEL: Record<StaffRole, string> = { admin: "Administrateur", analyste: "Analyste" };

const MAIN_LINKS = [
  { href: "/surfrider", label: "Accueil", Icon: House },
  { href: "/surfrider/frequentation", label: "Analyses", Icon: BarChart3 },
];

const GROUPS = [
  {
    title: "Observation",
    items: [
      { href: "/surfrider/spots", label: "Spots suivis", Icon: MapPin },
      { href: "/surfrider/sessions", label: "Journal des sessions", Icon: Waves },
      { href: "/surfrider/sante", label: "Santé des surfeurs", Icon: HeartPulse },
      { href: "/surfrider/signalements", label: "Signalements", Icon: Megaphone },
    ],
  },
  {
    title: "Gestion",
    items: [
      { href: "/surfrider/exports", label: "Exports de données", Icon: Download },
      { href: "/surfrider/equipe", label: "Équipage", Icon: Users, adminOnly: true },
      { href: "/surfrider/compte", label: "Mon compte", Icon: Settings2 },
    ],
  },
];

const PAGE_LABELS: Record<string, string> = Object.fromEntries(
  [...MAIN_LINKS, ...GROUPS.flatMap((group) => group.items)].map((item) => [item.href, item.label]),
);

function DashLogo() {
  return (
    <Link href="/surfrider" className="dash-brand" aria-label="Écume, accueil Surfrider">
      <span className="dash-brand-icon"><Waves aria-hidden="true" /></span>
      <span className="dash-sidebar-copy leading-tight">
        <span className="block text-base font-semibold tracking-[-0.025em] text-d-ink">Écume</span>
        <span className="mt-0.5 block text-sm text-d-muted">Espace Surfrider</span>
      </span>
    </Link>
  );
}

function NavGroup({ title, compact, children }: { title: string; compact: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <div className="dash-nav-group" role="group" aria-label={title}>
      {!compact && (
        <button type="button" className="dash-nav-heading" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <span>{title}</span><ChevronDown aria-hidden="true" className="size-3.5" />
        </button>
      )}
      <ul id={id} hidden={!compact && !open} className="dash-nav-group-links space-y-1">{children}</ul>
    </div>
  );
}

function NavList({ path, isAdmin, compact, onNavigate }: { path: string | null; isAdmin: boolean; compact: boolean; onNavigate?: () => void }) {
  const renderLink = (item: (typeof MAIN_LINKS)[number]) => {
    const active = item.href === "/surfrider" ? path === item.href : item.href === "/" ? path === "/" : path?.startsWith(item.href);
    return (
      <li key={item.href}>
        <Link href={item.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
          title={item.label} aria-label={item.label} className={`dash-nav-link ${active ? "is-active" : ""}`}>
          <item.Icon aria-hidden="true" className="size-[19px] shrink-0" strokeWidth={1.65} />
          <span className="dash-sidebar-copy">{item.label}</span>
        </Link>
      </li>
    );
  };
  return (
    <nav aria-label="Espace Surfrider" className="dash-nav">
      <ul className="space-y-1">{MAIN_LINKS.map(renderLink)}</ul>
      {GROUPS.map((group) => (
        <NavGroup key={group.title} title={group.title} compact={compact}>
          {group.items.filter((item) => isAdmin || !("adminOnly" in item && item.adminOnly)).map(renderLink)}
        </NavGroup>
      ))}
      <NavGroup title="Application" compact={compact}>
        {renderLink({ href: "/carte", label: "Carte des spots", Icon: MapIcon })}
        {renderLink({ href: "/", label: "Site Écume", Icon: Globe })}
      </NavGroup>
    </nav>
  );
}

function SidebarContent({ account, path, mobile = false, compact = false, onNavigate, onExpandSearch }: {
  account: Account; path: string | null; mobile?: boolean; compact?: boolean; onNavigate?: () => void; onExpandSearch?: () => void;
}) {
  const initials = account.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return (
    <>
      <div className="dash-sidebar-top">
        <div className="flex items-center justify-between">
          <DashLogo />
          {mobile && <button type="button" onClick={onNavigate} aria-label="Fermer le menu" className="dash-icon-button"><X className="size-5" /></button>}
        </div>
        <details className="dash-organization">
          <summary aria-label={`Organisation Surfrider, ${ROLE_LABEL[account.role]}`} title="Votre organisation" className="flex cursor-pointer items-center gap-3">
            <span className="dash-organization-icon"><Building2 aria-hidden="true" className="size-5" strokeWidth={1.6} /></span>
            <span className="dash-sidebar-copy min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-semibold text-d-ink">Votre organisation</span>
              <span className="mt-1 flex items-center gap-1.5 text-xs text-d-muted"><span className="size-1.5 rounded-full bg-d-blue" />{ROLE_LABEL[account.role]}</span>
            </span>
            <ChevronsUpDown aria-hidden="true" className="dash-sidebar-copy size-4 text-d-muted" />
          </summary>
          <div className="dash-organization-menu">
            <Link href="/surfrider/compte" onClick={onNavigate}><Settings2 className="size-4" />Paramètres du compte</Link>
            {account.role === "admin" && <Link href="/surfrider/equipe" onClick={onNavigate}><UserCog className="size-4" />Gérer l’équipe</Link>}
          </div>
        </details>
        <SearchBox compact={compact} onExpand={onExpandSearch} />
      </div>
      <NavList path={path} isAdmin={account.role === "admin"} compact={compact} onNavigate={onNavigate} />
      <div className="dash-sidebar-bottom">
        <div className="dash-sidebar-callout">
          <span className="block text-xs text-d-muted">La surveillance continue</span>
          <p className="mt-2 text-sm font-semibold text-d-ink">L’océan, toute l’année.</p>
          <p className="mt-1 text-xs leading-relaxed text-d-muted">Chaque session contribue à mieux connaître nos eaux.</p>
          <Link href="/carte" onClick={onNavigate} className="dash-primary mt-3 w-full"><MapIcon className="size-4" />Explorer la carte</Link>
        </div>
        <div className="dash-account-row">
          <Link href="/surfrider/compte" onClick={onNavigate} className="dash-account-link flex min-w-0 flex-1 items-center gap-2.5" title="Mon compte" aria-label={`Mon compte, ${account.name}`}>
            <span aria-hidden="true" className="dash-avatar">{initials}</span>
            <span className="dash-sidebar-copy min-w-0 leading-tight">
              <span className="block truncate text-sm font-medium text-d-ink">{account.name}</span>
              <span className="mt-1 block truncate text-xs text-d-muted">{account.email}</span>
            </span>
          </Link>
          <LogoutButton iconOnly className="dash-icon-button dash-account-logout" />
        </div>
      </div>
    </>
  );
}

function DashboardFrameLive({ account, notifications, children }: {
  account: Account; notifications: React.ReactNode; children: React.ReactNode;
}) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pageLabel = PAGE_LABELS[path] ?? "Espace Surfrider";
  return (
    <div className={`dash-workspace ${collapsed ? "dash-sidebar-collapsed" : ""}`}>
      <a href="#dashboard-content" className="dash-skip-link">Aller au contenu</a>
      <aside id="dashboard-sidebar" className="dash-sidebar" aria-label="Navigation principale"><SidebarContent account={account} path={path} compact={collapsed} onExpandSearch={() => setCollapsed(false)} /></aside>
      <Drawer.Backdrop isOpen={mobileOpen} onOpenChange={setMobileOpen}>
        <Drawer.Content placement="left">
          <Drawer.Dialog aria-label="Menu de l’Espace Surfrider" className="dash dash-mobile-sidebar">
            <SidebarContent account={account} path={path} mobile onNavigate={() => setMobileOpen(false)} />
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
      <div className="dash-window">
        <header className="dash-topbar">
          <button type="button" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Déployer la barre latérale" : "Réduire la barre latérale"}
            aria-expanded={!collapsed} aria-controls="dashboard-sidebar" className="dash-icon-button dash-desktop-toggle"><PanelLeft aria-hidden="true" className="size-[19px]" strokeWidth={1.7} /></button>
          <button type="button" onClick={() => setMobileOpen(true)} aria-label="Ouvrir le menu" aria-expanded={mobileOpen}
            className="dash-icon-button dash-mobile-toggle"><Menu aria-hidden="true" className="size-5" /></button>
          <nav aria-label="Fil d’Ariane" className="min-w-0">
            <ol className="flex items-center gap-2.5 text-sm">
              <li className="hidden text-d-muted sm:block"><Link href="/surfrider" className="hover:text-d-blue">Écume</Link></li>
              <li aria-hidden="true" className="hidden sm:block"><ChevronRight className="size-4 text-d-subtle" /></li>
              <li aria-current="page" className="truncate font-medium text-d-ink">{pageLabel}</li>
            </ol>
          </nav>
          {notifications}
          <Link href="/surfrider/exports" className="dash-docs-link"><BookOpen aria-hidden="true" className="size-[19px]" strokeWidth={1.7} /><span>Données</span></Link>
          <ThemeToggle defaultMode="light" className="ml-auto !size-8 !rounded-lg !border-transparent !text-d-muted hover:!bg-d-surface" />
        </header>
        <main id="dashboard-content" tabIndex={-1} className="dash-main">{children}</main>
        <footer className="dash-footer">Écume · Surfrider Foundation Europe<span>Ensemble, observons l’océan toute l’année.</span></footer>
      </div>
    </div>
  );
}

export function DashboardFrame(props: { account: Account; notifications: React.ReactNode; children: React.ReactNode }) {
  return <Suspense fallback={<div className="min-h-dvh bg-d-paper" />}><DashboardFrameLive {...props} /></Suspense>;
}
