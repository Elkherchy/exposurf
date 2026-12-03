import Link from "next/link";
import { Fingerprint, ShieldCheck, Waves } from "lucide-react";
import "@/app/auth.css";

export function AuthShell({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <main className={`auth-page ${className}`}>
    <a className="auth-skip" href="#auth-content">Aller au formulaire</a>
    <header className="auth-header"><Link href="/" className="auth-brand" aria-label="Écume, accueil"><Waves aria-hidden="true" /><span>écume.</span></Link><span className="auth-header-label">L’océan nous rassemble.</span><Link href="/carte">Explorer les spots</Link></header>
    <div className="auth-layout">
      <section className="auth-story" aria-label="L’équipage Écume">
        <div className="auth-kicker"><span /> L’ESPACE DE L’ÉQUIPAGE</div>
        <h2>Un océan.<br />Une équipe.<br /><span>Votre place.</span></h2>
        <p>Observer, comprendre et protéger l’eau.<br />Tout commence par les bonnes personnes.</p>
        <div className="auth-orbit" aria-hidden="true"><div className="auth-orbit-ring" /><div className="auth-orbit-ring" /><div className="auth-orbit-ring" /><div className="auth-wave-mark"><Waves /></div><div className="auth-float auth-float-one"><ShieldCheck /><span>Un accès à votre mesure<small>Les bonnes permissions, dès le départ.</small></span></div><div className="auth-float auth-float-two"><Fingerprint /><span>Votre clé. Votre espace.<small>Simple à ouvrir, personnel par nature.</small></span></div></div>
        <div className="auth-story-bottom"><span className="auth-avatars"><i>LM</i><i>AS</i><i>YK</i></span><span>Le même cap.<br /><strong>Un littoral en meilleure santé.</strong></span></div>
      </section>
      <section id="auth-content" className="auth-card" tabIndex={-1}>{children}</section>
    </div>
    <footer className="auth-footer"><span>Écume · Au plus près de l’eau.</span><div><Link href="/confidentialite">Confidentialité</Link><Link href="/surfrider/connexion">Espace Surfrider</Link></div></footer>
  </main>;
}
