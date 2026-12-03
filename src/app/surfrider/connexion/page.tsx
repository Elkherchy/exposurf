import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentStaff, safeNext } from "@/lib/auth";
import { countStaff, LOCKOUT } from "@/lib/staff";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LoginForm, SetupForm } from "./forms";

export const metadata: Metadata = { title: "Connexion — Espace Surfrider", robots: { index: false } };

export default function ConnexionPage({ searchParams }: PageProps<"/surfrider/connexion">) {
  return (
    <main className="dash relative flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-[26rem]">
        <Link href="/" className="mx-auto mb-8 flex w-fit items-center gap-2.5 text-d-ink">
          <span className="flex size-10 items-center justify-center rounded-xl bg-d-blue text-white">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
              <path
                d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M7 9.5C7 6.5 9.5 4 12.5 4c2 0 3.6 1 4.5 2.6-2.6-.3-4.5 1.3-4.5 3.9"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="leading-none">
            <span className="block text-lg font-bold tracking-[-0.01em]">ExpoSurf</span>
            <span className="mt-1 block text-[9px] font-medium tracking-[0.32em] text-d-subtle">SURFRIDER</span>
          </span>
        </Link>

        <section className="rounded-[14px] border border-d-line bg-d-card p-6 shadow-[0_1px_2px_#18181b08,0_12px_40px_-20px_#03257930] md:p-8">
          <Suspense fallback={<div aria-hidden="true" className="h-72 animate-pulse rounded-lg bg-d-surface" />}>
            <Content searchParams={searchParams} />
          </Suspense>
        </section>

        <Link
          href="/"
          className="mx-auto mt-6 flex w-fit items-center gap-1.5 text-sm text-d-muted transition-colors hover:text-d-ink"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Retour au site ExpoSurf
        </Link>
      </div>
    </main>
  );
}

const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

async function Content({ searchParams }: { searchParams: PageProps<"/surfrider/connexion">["searchParams"] }) {
  const params = await searchParams;
  const next = safeNext(str(params.next));
  if (await getCurrentStaff()) redirect(next);

  if ((await countStaff()) === 0) return <SetupForm />;

  const code = str(params.erreur);
  const error =
    code === "locked"
      ? `Trop d’essais : le compte est verrouillé ${LOCKOUT.minutes} minutes. Réessayez plus tard.`
      : code === "invalid"
        ? "E-mail ou mot de passe incorrect."
        : undefined;

  const demo =
    process.env.SURFRIDER_SHOW_DEMO === "1" && process.env.SURFRIDER_ADMIN_EMAIL && process.env.SURFRIDER_ADMIN_PASSWORD
      ? { email: process.env.SURFRIDER_ADMIN_EMAIL, password: process.env.SURFRIDER_ADMIN_PASSWORD }
      : null;

  return <LoginForm next={next} initialError={error} demo={demo} lockMinutes={LOCKOUT.minutes} maxFailures={LOCKOUT.maxFailures} />;
}
