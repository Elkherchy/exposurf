"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, MapIcon, Timer, UserRound, Waves } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const ITEMS = [
  { href: "/", label: "Spots", Icon: Waves },
  { href: "/session", label: "Session", Icon: Timer },
  { href: "/carte", label: "Carte", Icon: MapIcon },
  { href: "/moi", label: "Moi", Icon: UserRound },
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
    <Link href="/" className="flex items-center gap-2 font-display text-lg font-semibold tracking-display text-ink">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 text-primary-ink">
        <path
          d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M7 9.5C7 6.5 9.5 4 12.5 4c2 0 3.6 1 4.5 2.6-2.6-.3-4.5 1.3-4.5 3.9"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      ExpoSurf
    </Link>
  );
}

/** Ordinateur et tablette : barre en haut, lien actif souligné. */
function TopNavView({ path }: { path: string | null }) {
  const { pathname, isActive } = activeHelpers(path);
  const surfrider = pathname.startsWith("/surfrider");

  return (
    <header className="nav-drop sticky top-0 z-40 hidden border-b border-line bg-canvas/80 backdrop-blur-md md:block">
      <div className="mx-auto flex h-[4.5rem] max-w-[90rem] items-center gap-8 px-8">
        <Logo />
        <nav aria-label="Navigation principale" className="flex flex-1 justify-center">
          <ul className="flex gap-7">
            {ITEMS.map(({ href, label }) => {
              const active = isActive(href) && !surfrider;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex h-10 items-center text-sm transition-colors after:absolute after:inset-x-0 after:bottom-1 after:h-px after:origin-left after:bg-ink after:transition-transform after:duration-300 ${
                      active ? "text-ink after:scale-x-100" : "text-ink-muted after:scale-x-0 hover:text-ink"
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/surfrider"
            aria-current={surfrider ? "page" : undefined}
            className={`flex h-10 items-center rounded-lg px-3 text-sm transition-colors ${
              surfrider ? "text-ink" : "text-ink-muted hover:text-ink"
            }`}
          >
            Espace Surfrider
          </Link>
          <Link
            href="/session"
            className="group flex h-10 items-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-canvas transition-opacity hover:opacity-90"
          >
            Démarrer
            <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}

/** Mobile : barre du haut collante (logo, thème). */
export function MobileHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/85 pt-[env(safe-area-inset-top)] backdrop-blur-md md:hidden">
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
              className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium transition-colors before:absolute before:top-[-0.5rem] before:h-0.5 before:w-8 before:rounded-full before:bg-ink before:transition-opacity ${
                isActive(href) ? "text-ink before:opacity-100" : "text-ink-muted before:opacity-0 hover:text-ink"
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
