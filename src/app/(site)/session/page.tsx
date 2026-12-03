import { Suspense } from "react";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getSpots } from "@/lib/data";
import { PageShell, Skeleton } from "@/components/PageShell";
import { SessionTracker } from "./SessionTracker";
import { NeedProfile } from "@/components/NeedProfile";

export const metadata: Metadata = { title: "Session" };

export default function SessionPage({ searchParams }: PageProps<"/session">) {
  return (
    <PageShell>
      <Suspense fallback={<Skeleton className="h-[28rem] rounded-2xl" />}>
        <Session searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function Session({ searchParams }: { searchParams: PageProps<"/session">["searchParams"] }) {
  const [user, spots, params] = await Promise.all([getCurrentUser(), getSpots(), searchParams]);
  if (!user) return <NeedProfile next="/session" />;
  const initialSpot = typeof params.spot === "string" ? params.spot : null;

  return (
    <SessionTracker
      initialSpot={initialSpot}
      spots={spots.map((s) => ({ id: s._id, name: s.name, city: s.city, lat: s.lat, lon: s.lon }))}
    />
  );
}
