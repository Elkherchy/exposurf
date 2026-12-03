"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Drawer } from "@heroui/react";
import {
  Download,
  Globe,
  HeartPulse,
  KeyRound,
  LayoutDashboard,
  MapIcon,
  MapPin,
  Megaphone,
  Menu,
  UserCog,
  Users,
  Waves,
} from "lucide-react";
import { LogoutButton } from "./DashActions";

const GROUPS = [
  {
    title: "Espace Surfrider",
    items: [
      {
        href: "/surfrider",
        label: "Tableau de bord",
        Icon: LayoutDashboard,
        exact: true,
      },
      { href: "/surfrider/spots", label: "Spots", Icon: MapPin },
      { href: "/surfrider/sessions", label: "Sessions", Icon: Waves },
      { href: "/surfrider/sante", label: "Santé", Icon: HeartPulse },
      { href: "/surfrider/frequentation", label: "Fréquentation", Icon: Users },
      {
        href: "/surfrider/signalements",
        label: "Signalements",
        Icon: Megaphone,
      },
      { href: "/surfrider/exports", label: "Exports", Icon: Download },
    ],
  },
  {
    title: "Compte",
    items: [
      {
        href: "/surfrider/equipe",
        label: "Équipe",
        Icon: UserCog,
        adminOnly: true,
      },
      { href: "/surfrider/compte", label: "Mon compte", Icon: KeyRound },
    ],
  },
  {
    title: "Application",
    items: [
      { href: "/carte", label: "Carte des spots", Icon: MapIcon },
      { href: "/", label: "Site ExpoSurf", Icon: Globe },
    ],
  },
] as const;

function DashLogo() {
  return (
    <Link href="/surfrider" className="flex items-center gap-2.5 text-d-ink">
      <span className="flex size-9 items-center justify-center rounded-lg bg-d-blue text-white">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
          <path
            d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M7 9.5C7 6.5 9.5 4 12.5 4c2 0 3.6 1 4.5 2.6-2.6-.3-4.5 1.3-4.5 3.9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="leading-none">
        <span className="block text-[17px] font-bold tracking-[-0.01em]">
          ExpoSurf
        </span>
        <span className="mt-1 block text-[9px] font-medium tracking-[0.32em] text-d-subtle">
          SURFRIDER
        </span>
      </span>
    </Link>
  );
}

function NavList({
  path,
  isAdmin,
  onNavigate,
}: {
  path: string | null;
  isAdmin: boolean;
  onNavigate?: () => void;
}) {
  const isActive = (href: string, exact?: boolean) =>
    path !== null &&
    (exact ? path === href : path === href || path.startsWith(`${href}/`));

  return (
    <nav
      aria-label="Espace Surfrider"
      className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-5"
    >
      {GROUPS.map((group) => (
        <div key={group.title}>
          <p className="mb-2 px-3 text-[11px] font-semibold tracking-[0.06em] text-d-subtle uppercase">
            {group.title}
          </p>
          <ul className="flex flex-col gap-0.5">
            {group.items
              .filter(
                (item) => isAdmin || !("adminOnly" in item && item.adminOnly),
              )
              .map((item) => {
                const active = isActive(
                  item.href,
                  "exact" in item ? item.exact : false,
                );
                const Icon = item.Icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={`flex h-10 items-center gap-3 rounded-lg px-3 text-[14.5px] font-medium transition-colors ${
                        active
                          ? "bg-d-blue-soft text-d-blue shadow-[inset_3px_0_var(--d-blue)]"
                          : "text-d-muted hover:bg-d-surface hover:text-d-ink"
                      }`}
                    >
                      <Icon
                        aria-hidden="true"
                        className={`size-[18px] ${active ? "text-d-blue" : "text-d-subtle"}`}
                      />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter() {
  return (
    <div className="border-t border-d-line px-3 py-4">
      <LogoutButton className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[14.5px] font-medium text-d-muted transition-colors hover:bg-d-surface hover:text-d-ink disabled:opacity-60" />
      <p className="mt-3 px-3 text-xs text-d-subtle">
        Surfrider Foundation Europe
      </p>
    </div>
  );
}

function SidebarView({
  path,
  isAdmin,
}: {
  path: string | null;
  isAdmin: boolean;
}) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden h-dvh w-64 flex-col border-r border-d-line bg-d-card lg:flex">
      <div className="flex h-16 shrink-0 items-center border-b border-d-line px-5">
        <DashLogo />
      </div>
      <NavList path={path} isAdmin={isAdmin} />
      <SidebarFooter />
    </aside>
  );
}

function SidebarLive({ isAdmin }: { isAdmin: boolean }) {
  return <SidebarView path={usePathname()} isAdmin={isAdmin} />;
}

export function Sidebar({ isAdmin }: { isAdmin: boolean }) {
  return (
    <Suspense fallback={<SidebarView path={null} isAdmin={isAdmin} />}>
      <SidebarLive isAdmin={isAdmin} />
    </Suspense>
  );
}

function MobileMenuLive({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Ouvrir le menu"
        className="flex size-10 items-center justify-center rounded-lg border border-d-line text-d-ink lg:hidden"
      >
        <Menu aria-hidden="true" className="size-5" />
      </button>
      <Drawer.Backdrop isOpen={open} onOpenChange={setOpen}>
        <Drawer.Content placement="left">
          <Drawer.Dialog
            aria-label="Menu de l’Espace Surfrider"
            className="dash flex h-full w-72 max-w-[85vw] flex-col bg-d-card p-0"
          >
            <div className="flex h-16 shrink-0 items-center border-b border-d-line px-5">
              <DashLogo />
            </div>
            <NavList
              path={path}
              isAdmin={isAdmin}
              onNavigate={() => setOpen(false)}
            />
            <SidebarFooter />
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </>
  );
}

export function MobileMenu({ isAdmin }: { isAdmin: boolean }) {
  return (
    <Suspense
      fallback={
        <span className="flex size-10 items-center justify-center rounded-lg border border-d-line text-d-ink lg:hidden">
          <Menu aria-hidden="true" className="size-5" />
        </span>
      }
    >
      <MobileMenuLive isAdmin={isAdmin} />
    </Suspense>
  );
}
