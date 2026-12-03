import type { Metadata } from "next";
import Link from "next/link";
import { DocsLayout, PageHeader, PageShell } from "@/components/PageShell";
import { LegalSection } from "@/components/LegalText";
import { SITE } from "@/lib/site";
import { ContentsNav } from "@/components/InteriorContent";

export const metadata: Metadata = { title: "Mentions légales" };

const missing = <em className="text-danger not-italic">à renseigner avant la mise en ligne</em>;

const SECTIONS = [
  { id: "editeur", title: "Éditeur" },
  { id: "hebergement", title: "Hébergement" },
  { id: "donnees", title: "Données ouvertes" },
  { id: "responsabilite", title: "Responsabilité" },
  { id: "donnees-personnelles", title: "Données personnelles" },
];

export default function LegalPage() {
  return (
    <PageShell>
      <PageHeader eyebrow="Le projet Écume" title="Mentions légales" lead="Qui publie Écume, qui l’héberge, et d’où viennent ses données." />
      <DocsLayout sidebar={<ContentsNav items={SECTIONS} />}>
        <LegalSection id="editeur" title="Éditeur">
          <p>
            <strong>{SITE.publisher}</strong>. Directeur ou directrice de la publication : la personne responsable de l’équipe.
          </p>
          <p>Contact : {SITE.contact ? <a href={`mailto:${SITE.contact}`}>{SITE.contact}</a> : missing}.</p>
          <p>
            Écume est un projet réalisé pour la Nuit de l’Info 2026, sur le sujet proposé en 2020 par Surfrider Foundation Europe. Ce n’est pas un
            service de Surfrider Foundation, qui n’en est ni l’éditeur ni le responsable.
          </p>
        </LegalSection>

        <LegalSection id="hebergement" title="Hébergement">
          <p>Site : {SITE.host || missing}.</p>
          <p>Base de données : {SITE.database || missing}.</p>
        </LegalSection>

        <LegalSection id="donnees" title="Données ouvertes utilisées">
          <ul className="list-disc pl-5">
            <li>
              Prévisions marines et météo : <a href="https://open-meteo.com/">Open-Meteo</a>, licence CC BY 4.0.
            </li>
            <li>
              Qualité des eaux de baignade : <a href="https://www.data.gouv.fr/datasets/qualite-des-sites-de-baignade-1">data.gouv.fr</a>, Licence Ouverte 2.0.
            </li>
            <li>
              Fond de carte : <a href="https://www.openstreetmap.org/copyright">© les contributeurs d’OpenStreetMap</a>, licence ODbL.
            </li>
          </ul>
        </LegalSection>

        <LegalSection id="responsabilite" title="Responsabilité">
          <p>
            Le niveau de risque affiché pour un spot est un indicateur calculé à partir de la pluie récente, du classement officiel de l’eau et des
            signalements des surfeurs. Ce n’est pas un avis sanitaire : en cas de doute, suivez l’affichage de la plage et les consignes des autorités.
          </p>
        </LegalSection>

        <LegalSection id="donnees-personnelles" title="Données personnelles">
          <p>
            Tout ce que nous collectons, pourquoi et pour combien de temps : voir la <Link href="/confidentialite">politique de confidentialité</Link>.
          </p>
        </LegalSection>
      </DocsLayout>
    </PageShell>
  );
}
