import { Suspense } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { includeDemoPref, requireStaff } from "@/lib/auth";
import { getRecentReports, requestTime } from "@/lib/data";
import { DashboardFrame } from "../_components/DashNav";
import "../dashboard.css";

/** La session reste vérifiée côté serveur, y compris après expiration ou révocation. */
export default function EspaceLayout({ children }: LayoutProps<"/surfrider">) {
  return <div className="dash min-h-dvh"><Suspense fallback={<ShellSkeleton />}><Shell>{children}</Shell></Suspense></div>;
}

async function Shell({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  return (
    <DashboardFrame account={{ name: staff.name, email: staff.email, role: staff.role }}
      notifications={<Suspense fallback={<Notifications recent={0} />}><NotificationsWithReports /></Suspense>}>
      {children}
    </DashboardFrame>
  );
}

async function NotificationsWithReports() {
  const [now, includeDemo] = await Promise.all([requestTime(), includeDemoPref()]);
  const recent = (await getRecentReports(now, 7)).filter((report) => includeDemo || !report.demo).length;
  return <Notifications recent={recent} />;
}

function Notifications({ recent }: { recent: number }) {
  return (
    <Link href="/surfrider/signalements" aria-label={`Signalements des 7 derniers jours : ${recent}`} className="dash-icon-button relative">
      <Bell aria-hidden="true" className="size-[19px]" strokeWidth={1.7} />
      {recent > 0 && <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-d-blue px-1 text-[10px] font-semibold text-white tabular">{recent > 99 ? "99+" : recent}</span>}
    </Link>
  );
}

function ShellSkeleton() {
  return <div aria-hidden="true" className="min-h-dvh bg-d-paper p-4 lg:pl-72"><div className="h-[calc(100dvh-2rem)] animate-pulse rounded-2xl border border-d-line bg-d-card" /></div>;
}
