import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { AccessActivation } from "@/components/AccessFlows";
export const metadata: Metadata = { title: "Activer mon espace", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default function Page() { return <AuthShell><AccessActivation /></AuthShell>; }
