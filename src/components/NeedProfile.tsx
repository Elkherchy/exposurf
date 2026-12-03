import Link from "next/link";
import { ShieldCheck, Waves } from "lucide-react";
import { primaryButton } from "./PageShell";

export function NeedProfile({ next }: { next: string }) {
  return (
    <section className="ocean-profile-gate interior-profile-gate">
      <div className="ocean-profile-art"><Waves size={44} strokeWidth={1.2} aria-hidden="true" /><p>L’océan se vit.<br /><span>Il se protège aussi.</span></p><span className="ocean-eyebrow">VOTRE PROCHAINE SESSION COMMENCE ICI.</span></div>
      <div className="ocean-profile-content">
      <span className="ocean-step-icon mb-6"><Waves size={24} aria-hidden="true" /></span>
      <h1 className="font-display text-[2rem] leading-[1.05] font-medium tracking-display md:text-[2.5rem]">
        Un pseudo et c’est parti
      </h1>
      <p className="mt-3 leading-relaxed text-ink-muted">
        Pour enregistrer vos sessions, créez un profil : 10 secondes, sans e-mail ni mot de passe.
      </p>
      <Link href={`/bienvenue?next=${encodeURIComponent(next)}`} className={`${primaryButton} mt-6 h-12`}>
        Créer mon profil
      </Link>
      <p className="mt-5 flex items-center gap-2 text-sm text-ink-muted"><ShieldCheck size={16} aria-hidden="true" /> Vos données restent sous votre contrôle.</p>
      </div>
    </section>
  );
}
