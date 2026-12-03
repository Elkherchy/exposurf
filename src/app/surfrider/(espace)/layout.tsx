import { Suspense } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { includeDemoPref, requireStaff } from "@/lib/auth";
import { getRecentReports, requestTime } from "@/lib/data";
import { ROLE_LABEL, type Staff } from "@/lib/staff";
import { ThemeToggle } from "@/components/ThemeToggle";
import { MobileMenu, Sidebar } from "../_components/DashNav";
import { SearchBox } from "../_components/SearchBox";

/**
 * Coquille du back-office. Rien ne s'affiche sans session valide en base :
 * le proxy redirige déjà sans cookie, et cette vérification serveur couvre les sessions expirées ou révoquées.
 */
export default function EspaceLayout({ children }: LayoutProps<"/surfrider">) {
  return (
    <div className="dash min-h-dvh">
      <Suspense fallback={<ShellSkeleton />}>
        <Shell>{children}</Shell>
      </Suspense>
    </div>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  return (
    <>
      <Sidebar isAdmin={staff.role === "admin"} />
      <div className="flex min-h-dvh min-w-0 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-d-line bg-d-card/95 px-4 backdrop-blur md:px-8">
          <MobileMenu isAdmin={staff.role === "admin"} />
          <div className="flex min-w-0 flex-1 items-center">
            <SearchBox />
          </div>
          <Suspense fallback={<TopbarActions staff={staff} recent={0} />}>
            <TopbarWithReports staff={staff} />
          </Suspense>
        </header>
        <main className="mx-auto w-full max-w-[90rem] flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
        <footer className="border-t border-d-line px-4 py-5 text-xs text-d-subtle md:px-8">
          ExpoSurf, Espace Surfrider. Données issues des sessions partagées par les surfeurs.
        </footer>
      </div>
    </>
  );
}

async function TopbarWithReports({ staff }: { staff: Staff }) {
  const [now, includeDemo] = await Promise.all([requestTime(), includeDemoPref()]);
  const recent = (await getRecentReports(now, 7)).filter((r) => includeDemo || !r.demo).length;
  return <TopbarActions staff={staff} recent={recent} />;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

function TopbarActions({ staff, recent }: { staff: Staff; recent: number }) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <ThemeToggle className="hidden sm:flex" />
      <Link
        href="/surfrider/signalements"
        aria-label={`Signalements des 7 derniers jours : ${recent}`}
        className="relative flex size-10 items-center justify-center rounded-lg border border-d-line text-d-ink transition-colors hover:border-d-subtle"
      >
        <Bell aria-hidden="true" className="size-[18px]" />
        {recent > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-d-blue px-1 text-[11px] font-semibold text-white tabular">
            {recent > 99 ? "99+" : recent}
          </span>
        )}
      </Link>
      <Link href="/surfrider/compte" className="ml-1 flex items-center gap-2.5 rounded-lg p-0.5 pr-1 transition-colors hover:bg-d-surface">
        <span
          aria-hidden="true"
          className="flex size-10 items-center justify-center rounded-full bg-d-blue-soft text-sm font-semibold text-d-navy"
        >
          {initials(staff.name)}
        </span>
        <span className="hidden leading-tight md:block">
          <span className="block max-w-40 truncate text-sm font-medium text-d-ink">{staff.name}</span>
          <span className="block text-xs text-d-muted">{ROLE_LABEL[staff.role]}</span>
        </span>
        <span className="sr-only">Mon compte</span>
      </Link>
    </div>
  );
}

function ShellSkeleton() {
  return (
    <div aria-hidden="true" className="flex min-h-dvh">
      <div className="hidden w-64 border-r border-d-line bg-d-card lg:block" />
      <div className="flex-1">
        <div className="h-16 border-b border-d-line bg-d-card" />
        <div className="mx-auto max-w-[90rem] px-4 py-8 md:px-8">
          <div className="h-10 w-64 animate-pulse rounded-lg bg-d-surface" />
          <div className="mt-6 h-28 animate-pulse rounded-[14px] bg-d-surface" />
        </div>
      </div>
    </div>
  );
}
