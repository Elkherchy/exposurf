import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { RecoveryForm } from "@/components/AccessFlows";
export const metadata: Metadata = { title: "Retrouver mon accès", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default function Page() { return <AuthShell><RecoveryForm /></AuthShell>; }
