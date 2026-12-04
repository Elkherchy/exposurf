import Link from "next/link";
import { ChevronDown, CloudSun, Database, Waves } from "lucide-react";
import { Logo } from "./AppNav";

const LINKS = [
  { href: "/", label: "Les spots" },
  { href: "/carte", label: "Carte" },
  { href: "/session", label: "Session" },
  { href: "/signaler", label: "Signaler" },
  { href: "/moi", label: "Mon espace" },
  { href: "/vestiaire", label: "Vestiaire" },
  { href: "/casse-site", label: "Casse-site" },
  { href: "/info-ou-intox", label: "Info ou Intox" },
  { href: "/surfrider", label: "Surfrider" },
];

const SOURCES = [
  { href: "https://open-meteo.com/en/docs/marine-weather-api", label: "Open-Meteo — prévisions marines" },
  { href: "https://www.data.gouv.fr/datasets/qualite-des-sites-de-baignade-1", label: "Qualité des eaux de baignade" },
  { href: "https://www.openstreetmap.org/copyright", label: "OpenStreetMap — carte des spots" },
  { href: "https://www.surfrider.eu", label: "Surfrider Foundation" },
];

const PARTNERS = [
  { href: SOURCES[0].href, label: "Prévisions Open-Meteo", Icon: CloudSun },
  { href: SOURCES[1].href, label: "Données publiques sur la qualité de l’eau", Icon: Database },
  { href: SOURCES[3].href, label: "Surfrider Foundation", Icon: Waves },
];

export function SiteFooter() {
  return (
    <footer className="replica-footer">
      <div className="replica-footer-inner">
        <div className="replica-footer-top">
          <div className="replica-footer-brand"><Logo /><p>Un océan. Trois réflexes. Toutes vos sessions.</p></div>
          <nav className="replica-footer-nav" aria-label="Navigation du pied de page">
            {LINKS.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
            <details className="replica-footer-sources"><summary>Nos sources<ChevronDown size={13} aria-hidden="true" /></summary><div>{SOURCES.map(({ href, label }) => <a key={href} href={href} target="_blank" rel="noopener noreferrer">{label}<span className="sr-only"> (nouvel onglet)</span></a>)}</div></details>
          </nav>
        </div>
        <div className="replica-footer-bottom">
          <div className="replica-footer-credit"><p>© 2026 Écume · Nuit de l’Info</p><span>Sur le sujet proposé par Surfrider Foundation en 2020.</span></div>
          <div className="replica-footer-right"><nav aria-label="Informations légales" className="replica-footer-legal"><Link href="/confidentialite">Confidentialité</Link><Link href="/mentions-legales">Mentions légales</Link><Link href="/statistiques">Statistiques de visite</Link></nav><p>Le niveau de risque est un indicateur, pas un avis sanitaire.</p></div>
          <nav className="replica-footer-icons" aria-label="Données ouvertes et Surfrider">{PARTNERS.map(({ href, label, Icon }) => <a key={href} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} (nouvel onglet)`} title={label}><Icon aria-hidden="true" /></a>)}</nav>
        </div>
      </div>
    </footer>
  );
}
