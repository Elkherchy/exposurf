import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { AccessTracking } from "@/components/AccessFlows";
export const metadata: Metadata = { title: "Suivre ma demande", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default function Page() { return <AuthShell><AccessTracking /></AuthShell>; }
