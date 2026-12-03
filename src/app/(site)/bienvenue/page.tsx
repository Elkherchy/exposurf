import { Suspense } from "react";
import type { Metadata } from "next";
import { Check } from "lucide-react";
import { OnboardingForm } from "./OnboardingForm";
import { PageHeader, PageShell, Skeleton } from "@/components/PageShell";

export const metadata: Metadata = { title: "Créer mon profil" };

const PROMISES = [
  "Pas d’e-mail ni de nom : un pseudo suffit.",
  "Surfrider reçoit vos sessions sans votre pseudo.",
  "Vous supprimez tout en un geste, quand vous voulez.",
];

export default function WelcomePage() {
  return (
    <PageShell>
      <PageHeader
        eyebrow="Rejoindre la communauté"
        title="Créer mon profil"
        lead="Avant d’aller à l’eau, voyez le risque de pollution du spot. Après, votre session part à Surfrider Foundation pour réclamer une surveillance de l’eau toute l’année, pas seulement l’été."
      />
      <ul className="panel mb-8 grid gap-px overflow-hidden bg-line md:grid-cols-3">
        {PROMISES.map((p) => (
          <li key={p} className="flex items-start gap-3 bg-card px-5 py-4 text-sm">
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-flag-vert" strokeWidth={2.4} />
            {p}
          </li>
        ))}
      </ul>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <OnboardingForm />
      </Suspense>
    </PageShell>
  );
}
