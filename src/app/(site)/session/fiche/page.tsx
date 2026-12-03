import { Suspense } from "react";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getSpots } from "@/lib/data";
import { PageShell, Skeleton } from "@/components/PageShell";
import { NeedProfile } from "@/components/NeedProfile";
import { SessionForm } from "./SessionForm";

export const metadata: Metadata = { title: "Fiche de session" };

export default function SessionFormPage() {
  return (
    <PageShell>
      <Suspense fallback={<Skeleton className="h-[40rem]" />}>
        <FormLoader />
      </Suspense>
    </PageShell>
  );
}

async function FormLoader() {
  const [user, spots] = await Promise.all([getCurrentUser(), getSpots()]);
  if (!user) return <NeedProfile next="/session/fiche" />;
  return (
    <SessionForm
      defaultActivity={user.activity}
      consentHealth={user.consentHealth}
      spots={spots.map((s) => ({ id: s._id, label: `${s.name}, ${s.city}` }))}
    />
  );
}
