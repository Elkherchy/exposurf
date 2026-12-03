import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { SecurityPanel } from "../../_components/SecurityPanel";
import { PageTitle, PageSkeleton } from "../../_components/ui";
export default function WelcomePage() { return <Suspense fallback={<PageSkeleton />}><Welcome /></Suspense>; }
async function Welcome() { const me = await requireStaff(); return <><PageTitle title={`Bienvenue à bord, ${me.name.split(" ")[0]}.`} description="Votre accès est actif. Prenez vos repères, puis retrouvons-nous au plus près de l’eau." /><SecurityPanel welcome /></>; }
