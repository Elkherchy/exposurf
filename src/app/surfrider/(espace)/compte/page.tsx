import { Suspense } from "react";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/staff";
import { TIMEZONE } from "@/lib/forecast";
import { SecurityPanel } from "../../_components/SecurityPanel";
import { PasswordChangeForm } from "../../_components/AccountForms";
import { Badge, Card, PageSkeleton, PageTitle, PanelTitle } from "../../_components/ui";

export const metadata: Metadata = { title: "Mon compte — Espace Surfrider" };

export default function AccountPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Account />
    </Suspense>
  );
}

const when = (d?: Date) =>
  d ? d.toLocaleString("fr-FR", { timeZone: TIMEZONE, day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "–";

async function Account() {
  const staff = await requireStaff("/surfrider/compte");
  return (
    <>
      <PageTitle title="Mon compte" subtitle="Vos informations et votre mot de passe." />
      <div className="grid gap-6">
        <Card className="overflow-hidden">
          <dl className="grid gap-px bg-d-line sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Nom", staff.name],
              ["Adresse e-mail", staff.email],
              ["Compte créé", when(staff.createdAt)],
              ["Dernière connexion", when(staff.lastLoginAt)],
            ].map(([label, value]) => (
              <div key={label} className="bg-d-card px-5 py-4">
                <dt className="text-xs text-d-muted">{label}</dt>
                <dd className="mt-1.5 truncate text-[15px] font-medium text-d-ink">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center gap-3 border-t border-d-line px-5 py-3 text-sm text-d-muted">
            Rôle <Badge tone={staff.role === "admin" ? "blue" : "neutral"}>{ROLE_LABEL[staff.role]}</Badge>
          </div>
        </Card>
        <Card className="p-5 md:p-6">
          <PanelTitle title="Changer le mot de passe" description="Les autres sessions ouvertes avec ce compte seront fermées." />
          <PasswordChangeForm />
        </Card>
        <SecurityPanel />
      </div>
    </>
  );
}
