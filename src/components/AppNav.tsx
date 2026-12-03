"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapIcon, Play, Timer, UserRound, Waves } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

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
    <Link href="/" className="ocean-logo" aria-label="ExpoSurf, accueil">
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
      <span>expo<span className="ocean-logo-light">surf</span><span className="ocean-logo-period">.</span></span>
    </Link>
  );
}

/** Navigation en capsule, onglet actif éclairé et actions à droite. */
function TopNavView({ path }: { path: string | null }) {
  const { pathname, isActive } = activeHelpers(path);
  const surfrider = pathname.startsWith("/surfrider");

  return (
    <header className="ocean-topnav sticky top-0 z-40 hidden md:block">
      <a href="#main-content" className="ocean-skip-link">Aller au contenu</a>
      <div className="ocean-container ocean-topnav-inner">
        <Logo />
        <nav aria-label="Navigation principale" className="flex flex-1 justify-center">
          <ul className="ocean-nav-items">
            {ITEMS.map(({ href, label }) => {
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
          </ul>
        </nav>
        <div className="ocean-nav-actions">
          <ThemeToggle />
          <Link
            href="/surfrider"
            aria-current={surfrider ? "page" : undefined}
            className={`ocean-staff-link ${surfrider ? "text-ink" : "text-ink-muted hover:text-ink"}`}
          >
            Espace Surfrider
          </Link>
          <Link
            href="/session"
            className="ocean-button ocean-button-primary ocean-nav-cta"
          >
            <Play aria-hidden="true" className="size-3.5" /> Ma session
          </Link>
        </div>
      </div>
    </header>
  );
}

/** Mobile : barre du haut collante (logo, thème). */
export function MobileHeader() {
  return (
    <header className="ocean-mobile-header sticky top-0 z-40 pt-[env(safe-area-inset-top)] md:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <Logo />
        <ThemeToggle />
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
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/85 px-3 pt-2 backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4 gap-1">
        {ITEMS.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={`relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[0.8rem] font-medium transition-colors ${
                isActive(href) ? "bg-primary/10 text-primary-ink" : "text-ink-muted hover:text-ink"
              }`}
            >
              <Icon aria-hidden="true" className="size-5" strokeWidth={1.8} />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
