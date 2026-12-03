import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { ROLE_LABEL, listStaff } from "@/lib/staff";
import { TIMEZONE } from "@/lib/forecast";
import { AddMemberForm, RemoveMemberButton } from "../../_components/AccountForms";
import { Badge, Card, PageSkeleton, PageTitle, PanelTitle } from "../../_components/ui";

export const metadata: Metadata = { title: "Équipe — Espace Surfrider" };

export default function TeamPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Team />
    </Suspense>
  );
}

const day = (d?: Date) =>
  d ? d.toLocaleDateString("fr-FR", { timeZone: TIMEZONE, day: "numeric", month: "short", year: "numeric" }) : "Jamais";

async function Team() {
  const me = await requireAdmin();
  const members = await listStaff();

  return (
    <>
      <PageTitle
        title="Équipe"
        subtitle="Surfrider Foundation"
        description="Les comptes qui accèdent à l’Espace Surfrider. Les analystes consultent et exportent ; les administrateurs gèrent aussi l’équipe."
      />
      <div className="grid gap-6">
        <Card className="p-5 md:p-6">
          <PanelTitle title={`${members.length} membre${members.length > 1 ? "s" : ""}`} description="Comptes enregistrés en base." />
          <div className="overflow-x-auto rounded-lg border border-d-line">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead className="bg-d-surface text-[13px] text-d-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Nom</th>
                  <th scope="col" className="px-4 py-3 font-medium">Rôle</th>
                  <th scope="col" className="px-4 py-3 font-medium">Dernière connexion</th>
                  <th scope="col" className="px-4 py-3 font-medium">Ajouté le</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-d-line">
                {members.map((m) => (
                  <tr key={m._id} className="bg-d-card">
                    <th scope="row" className="px-4 py-3 font-medium text-d-ink">
                      {m.name}
                      {m._id === me._id && <span className="ml-2 text-xs font-normal text-d-muted">(vous)</span>}
                      <span className="block text-xs font-normal text-d-muted">{m.email}</span>
                    </th>
                    <td className="px-4 py-3">
                      <Badge tone={m.role === "admin" ? "blue" : "neutral"}>{ROLE_LABEL[m.role]}</Badge>
                    </td>
                    <td className="px-4 py-3 text-d-muted tabular">{day(m.lastLoginAt)}</td>
                    <td className="px-4 py-3 text-d-muted tabular">{day(m.createdAt)}</td>
                    <td className="px-4 py-3 text-right">{m._id !== me._id && <RemoveMemberButton id={m._id} name={m.name} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card className="p-5 md:p-6">
          <PanelTitle title="Ajouter un membre" description="Le compte est créé en base avec un mot de passe provisoire haché." />
          <AddMemberForm />
        </Card>
      </div>
    </>
  );
}
