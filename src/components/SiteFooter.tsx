import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "./AppNav";

const COLUMNS = [
  {
    title: "Application",
    links: [
      { href: "/", label: "Spots" },
      { href: "/session", label: "Démarrer une session" },
      { href: "/carte", label: "Carte" },
      { href: "/signaler", label: "Signaler une pollution" },
      { href: "/moi", label: "Mon espace" },
    ],
  },
  {
    title: "Données",
    links: [
      { href: "https://open-meteo.com/en/docs/marine-weather-api", label: "Open-Meteo", external: true },
      { href: "https://www.data.gouv.fr/datasets/qualite-des-sites-de-baignade-1", label: "Qualité des eaux de baignade", external: true },
      { href: "https://www.openstreetmap.org/copyright", label: "OpenStreetMap", external: true },
    ],
  },
  {
    title: "Surfrider",
    links: [
      { href: "/surfrider", label: "Espace Surfrider" },
      { href: "https://www.surfrider.eu", label: "surfrider.eu", external: true },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="ocean-footer border-t border-line pb-24 md:pb-0">
      <div className="ocean-container grid gap-10 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)] md:py-16">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-ink-muted">
            Savoir si l’eau est sûre avant d’y aller, et aider Surfrider Foundation à surveiller la qualité de l’eau toute
            l’année.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-sm font-medium text-ink">{col.title}</h2>
            <ul className="mt-4 flex flex-col gap-2.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  {"external" in l ? (
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-ink-muted transition-colors hover:text-ink"
                    >
                      {l.label}
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                      <span className="sr-only">(nouvel onglet)</span>
                    </a>
                  ) : (
                    <Link href={l.href} className="text-sm text-ink-muted transition-colors hover:text-ink">
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="ocean-container flex flex-col gap-4 border-t border-line py-6 text-sm text-ink-muted lg:flex-row lg:justify-between">
        <p>Projet de la Nuit de l’Info 2026, sur le sujet proposé par Surfrider Foundation en 2020.</p>
        <nav aria-label="Informations légales" className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href="/mentions-legales" className="hover:text-ink">Mentions légales</Link>
          <Link href="/confidentialite" className="hover:text-ink">Confidentialité</Link>
          <Link href="/statistiques" className="hover:text-ink">Statistiques de visite</Link>
        </nav>
        <p>Le niveau de risque est un indicateur, pas un avis sanitaire.</p>
      </div>
    </footer>
  );
}
