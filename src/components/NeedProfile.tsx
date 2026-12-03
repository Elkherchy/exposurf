import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { primaryButton } from "./PageShell";

export function NeedProfile({ next }: { next: string }) {
  return (
    <section className="panel mx-auto max-w-xl p-6 md:p-8">
      <h1 className="font-display text-[2rem] leading-[1.05] font-medium tracking-display md:text-[2.5rem]">
        Un pseudo et c’est parti
      </h1>
      <p className="mt-3 leading-relaxed text-ink-muted">
        Pour enregistrer vos sessions, créez un profil : 10 secondes, sans e-mail ni mot de passe.
      </p>
      <Link href={`/bienvenue?next=${encodeURIComponent(next)}`} className={`${primaryButton} mt-6 h-12`}>
        Créer mon profil
        <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
      </Link>
    </section>
  );
}
