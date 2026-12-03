import { Suspense } from "react";
import type { Metadata } from "next";
import { getSpots } from "@/lib/data";
import { PageHeader, PageShell, Skeleton } from "@/components/PageShell";
import { ReportForm } from "./ReportForm";

export const metadata: Metadata = { title: "Signaler une pollution" };

// Ce qui se passe après l'envoi : une vraie séquence, d'où la numérotation.
const AFTER = [
  "Le niveau de risque du spot monte pendant 48 h.",
  "Les surfeurs qui consultent le spot sont prévenus.",
  "Surfrider reçoit le signalement pour son suivi de la qualité de l’eau.",
];

export default function ReportPage({ searchParams }: PageProps<"/signaler">) {
  return (
    <PageShell>
      <PageHeader
        eyebrow="Observer et transmettre"
        title="Signaler une pollution"
        lead="Déchets, mousse, odeur, eau trouble : décrivez ce que vous voyez, même sans être allé à l’eau."
      />
      <ol aria-label="Après votre signalement" className="panel mb-8 grid gap-px overflow-hidden bg-line md:grid-cols-3">
        {AFTER.map((step, i) => (
          <li key={step} className="flex gap-3 bg-card px-5 py-4 text-sm">
            <span className="font-mono text-xs leading-5 text-primary-ink tabular">{String(i + 1).padStart(2, "0")}</span>
            {step}
          </li>
        ))}
      </ol>
      <Suspense fallback={<Skeleton className="h-[32rem]" />}>
        <Loader searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function Loader({ searchParams }: { searchParams: PageProps<"/signaler">["searchParams"] }) {
  const [spots, params] = await Promise.all([getSpots(), searchParams]);
  return (
    <ReportForm
      initialSpot={typeof params.spot === "string" ? params.spot : ""}
      spots={spots.map((s) => ({ id: s._id, label: `${s.name}, ${s.city}` }))}
    />
  );
}
