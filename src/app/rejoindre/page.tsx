import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { AccessRequestForm } from "@/components/AccessFlows";
export const metadata: Metadata = { title: "Rejoindre l’équipage", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default function Page() { return <AuthShell><AccessRequestForm /></AuthShell>; }
