import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { CrewConsole } from "../../_components/CrewConsole";
import { AddMemberForm } from "../../_components/AccountForms";
import { Card, PageSkeleton, PageTitle, PanelTitle } from "../../_components/ui";
export const metadata: Metadata = { title: "Équipage — Espace Surfrider" };
export default function TeamPage() { return <Suspense fallback={<PageSkeleton />}><Team /></Suspense>; }
async function Team() { await requireAdmin(); return <><PageTitle title="Équipage" subtitle="Du premier jour au dernier." description="Accueillir, accompagner et transmettre : le parcours des comptes de l’équipe." /><CrewConsole /><Card className="mt-6 p-5 md:p-6"><PanelTitle title="Préparer l’arrivée d’un membre" description="Cette demande devra être validée par un autre administrateur. Le membre choisira lui-même son mot de passe." /><AddMemberForm /></Card></>; }
