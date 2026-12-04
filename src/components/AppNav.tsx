"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ChevronDown, MapIcon, Menu, Timer, UserRound, Waves, X } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import "./MobileTabs.css";

const ITEMS = [
  { href: "/", label: "Les spots", Icon: Waves },
  { href: "/session", label: "Session", Icon: Timer },
  { href: "/carte", label: "Carte", Icon: MapIcon },
  { href: "/moi", label: "Mon espace", Icon: UserRound },
] as const;

/** Écrans où la navigation gênerait : saisie plein écran, inscription. */
const HIDDEN_ON_MOBILE = ["/bienvenue", "/session/fiche"];

/** `path` vaut null dans le repli statique (avant que l'URL soit connue sur une route dynamique). */
function activeHelpers(path: string | null) {
  const pathname = path ?? "";
  return {
    pathname,
    isActive: (href: string) =>
      path !== null && (href === "/" ? pathname === "/" || pathname.startsWith("/spots") : pathname.startsWith(href)),
  };
}

export function TopNav() {
  return (
    <Suspense fallback={<TopNavView path={null} />}>
      <TopNavLive />
    </Suspense>
  );
}

export function BottomNav() {
  return (
    <Suspense fallback={<BottomNavView path={null} />}>
      <BottomNavLive />
    </Suspense>
  );
}

function TopNavLive() {
  return <TopNavView path={usePathname()} />;
}

function BottomNavLive() {
  return <BottomNavView path={usePathname()} />;
}

export function Logo() {
  return (
    <Link href="/" className="ocean-logo" aria-label="Écume, accueil">
      <span className="ocean-logo-mark"><svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M7 9.5C7 6.5 9.5 4 12.5 4c2 0 3.6 1 4.5 2.6-2.6-.3-4.5 1.3-4.5 3.9"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg></span>
      <span className="ecume-wordmark">écume<span className="ocean-logo-period">.</span></span>
    </Link>
  );
}

/** En-tête : marque à gauche, navigation centrée, actions à droite. */
function TopNavView({ path }: { path: string | null }) {
  const { pathname, isActive } = activeHelpers(path);
  const surfrider = pathname.startsWith("/surfrider");
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);

  return (
    <header className={`ocean-topnav replica-header sticky top-0 z-40 hidden md:block ${pathname === "/" ? "replica-home-header" : ""} ${scrolled ? "replica-header-scrolled" : ""}`}>
      <a href="#main-content" className="ocean-skip-link">Aller au contenu</a>
      <div className="ocean-container ocean-topnav-inner">
        <Logo />
        <nav aria-label="Navigation principale" className="flex flex-1 justify-center">
          <ul className="ocean-nav-items">
            {ITEMS.filter(({ href }) => href !== "/session").map(({ href, label }) => {
              const active = isActive(href) && !surfrider;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`ocean-nav-link ${active ? "is-active" : ""}`}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
            <li><Link href="/vestiaire" className={`ocean-nav-link ${isActive("/vestiaire") ? "is-active" : ""}`} aria-current={isActive("/vestiaire") ? "page" : undefined}>Vestiaire</Link></li>
            <li><details className="replica-challenges-menu"><summary className="ocean-nav-link" aria-label="Défis partenaires">Défis<ChevronDown size={13} aria-hidden="true" /></summary><div><Link href="/casse-site" onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>Casse-site</Link><Link href="/info-ou-intox" onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>Info ou Intox</Link></div></details></li>
          </ul>
        </nav>
        <div className="ocean-nav-actions">
          <details className="replica-language"><summary aria-label="Langue du site : français">FR<ChevronDown size={13} aria-hidden="true" /></summary><div><p>Français <Check size={14} aria-hidden="true" /></p><span>Apparence <ThemeToggle /></span></div></details>
          <Link
            href="/surfrider"
            aria-current={surfrider ? "page" : undefined}
            className={`ocean-staff-link ${surfrider ? "text-ink" : "text-ink-muted hover:text-ink"}`}
          >
            <span className="replica-community-dot" aria-hidden="true" />Espace Surfrider
          </Link>
          <Link
            href="/session"
            className="replica-nav-cta"
          >
            Ma session
          </Link>
        </div>
      </div>
    </header>
  );
}

/** Mobile : barre du haut collante (logo, thème). */
export function MobileHeader() {
  return (
    <header className="ocean-mobile-header replica-mobile-header sticky top-0 z-40 pt-[env(safe-area-inset-top)] md:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <Logo />
        <details className="replica-mobile-menu"><summary aria-label="Ouvrir le menu"><Menu size={22} className="replica-menu-open" aria-hidden="true" /><X size={22} className="replica-menu-close" aria-hidden="true" /></summary><div><nav aria-label="Menu principal">{ITEMS.map(({ href, label }) => <Link key={href} href={href} onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>{label}</Link>)}<Link href="/vestiaire" onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>Vestiaire</Link><Link href="/casse-site" onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>Casse-site</Link><Link href="/info-ou-intox" onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>Info ou Intox</Link><Link href="/surfrider" onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>Espace Surfrider</Link></nav><span>Apparence<ThemeToggle /></span></div></details>
      </div>
    </header>
  );
}

/** Mobile : onglets en bas, à portée de pouce. */
function BottomNavView({ path }: { path: string | null }) {
  const { pathname, isActive } = activeHelpers(path);
  if (pathname.startsWith("/surfrider") || HIDDEN_ON_MOBILE.some((p) => pathname.startsWith(p))) return null;

  return (
    <nav
      aria-label="Navigation principale"
      className="ecume-mobile-tabs"
    >
      <ul className="ecume-mobile-tabs-list">
        {ITEMS.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className="ecume-mobile-tab"
            >
              <Icon aria-hidden="true" className="ecume-mobile-tab-icon" strokeWidth={1.8} />
              <span>{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
