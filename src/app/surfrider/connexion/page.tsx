import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentStaff, safeNext } from "@/lib/auth";
import { countStaff } from "@/lib/staff";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm, SetupForm } from "./forms";
import "./connexion.css";
export const metadata: Metadata = { title: "Bienvenue à bord", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default function LoginPage({ searchParams }: PageProps<"/surfrider/connexion">) {
  return <AuthShell className="auth-login-page"><Suspense fallback={<p role="status">Préparation de votre espace…</p>}><Content searchParams={searchParams} /></Suspense></AuthShell>;
}
async function Content({ searchParams }: { searchParams: PageProps<"/surfrider/connexion">["searchParams"] }) {
  const params = await searchParams; const next = safeNext(params.next);
  if (await getCurrentStaff()) redirect(next);
  if ((await countStaff()) === 0) return <SetupForm requiresKey={process.env.NODE_ENV === "production" || Boolean(process.env.AUTH_SETUP_SECRET)} />;
  const demo = process.env.NODE_ENV !== "production" && process.env.SURFRIDER_SHOW_DEMO === "1" && process.env.SURFRIDER_ADMIN_EMAIL && process.env.SURFRIDER_ADMIN_PASSWORD ? { email: process.env.SURFRIDER_ADMIN_EMAIL, password: process.env.SURFRIDER_ADMIN_PASSWORD } : null;
  return <LoginForm next={next} initialError={params.erreur ? "Connexion refusée. Vérifiez vos identifiants ou réessayez plus tard." : undefined} demo={demo} />;
}
