"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { FileDown, Fingerprint, ShieldCheck } from "lucide-react";

const PROMISES = [
  { Icon: Fingerprint, label: "Profil pseudonyme" },
  { Icon: FileDown, label: "Données exportables" },
  { Icon: ShieldCheck, label: "Consentements séparés" },
];

export function OceanClosing() {
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = section.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      element.dataset.live = String(entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="replica-closing" ref={section} aria-labelledby="closing-title">
      <div className="replica-closing-dots" aria-hidden="true" />
      <div className="replica-closing-inner">
        <h2 id="closing-title" className="sr-only">Votre océan, vos sessions, vos données.</h2>
        <p className="replica-closing-lead">Écume réunit les conditions de votre spot, vos sessions et vos observations pour mieux connaître l’océan.</p>
        <ul className="replica-closing-promises">{PROMISES.map(({ Icon, label }) => <li key={label}><span><Icon aria-hidden="true" /></span>{label}</li>)}</ul>
        <div className="replica-closing-actions"><Link href="/bienvenue" className="replica-button replica-closing-primary">Créer mon profil</Link><Link href="/surfrider" className="replica-button replica-secondary">Espace Surfrider</Link></div>
        <Link href="/confidentialite" className="replica-closing-link">Notre approche des données personnelles</Link>
      </div>
    </section>
  );
}
