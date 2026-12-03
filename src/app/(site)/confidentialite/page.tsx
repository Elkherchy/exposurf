import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, PageShell } from "@/components/PageShell";
import { LegalSection, LegalTable } from "@/components/LegalText";
import { AudienceOptOut } from "@/components/AudienceOptOut";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Confidentialité" };

export default function PrivacyPage() {
  return (
    <PageShell>
      <PageHeader
        title="Confidentialité"
        lead="ExpoSurf fonctionne avec un pseudonyme, sans e-mail ni nom, sans traceur publicitaire. Voici exactement ce que le site enregistre."
      />
      <div className="flex flex-col gap-10">
        <LegalSection id="bref" title="En bref">
          <ul className="list-disc pl-5">
            <li>Un pseudonyme suffit : pas d’e-mail, pas de nom, pas de trace GPS.</li>
            <li>Le suivi santé est facultatif et se coupe à tout moment.</li>
            <li>Vous pouvez télécharger ou effacer toutes vos données depuis Mon espace.</li>
            <li>Aucun cookie publicitaire, aucun script de réseau social, aucune police chargée chez Google.</li>
          </ul>
        </LegalSection>

        <LegalSection id="responsable" title="Responsable du traitement">
          <p>
            <strong>{SITE.publisher}</strong>
            {SITE.contact ? (
              <>
                , joignable à <a href={`mailto:${SITE.contact}`}>{SITE.contact}</a>
              </>
            ) : null}
            . Détails dans les <Link href="/mentions-legales">mentions légales</Link>.
          </p>
        </LegalSection>

        <LegalSection id="donnees" title="Données enregistrées">
          <LegalTable
            head={["Donnée", "Pourquoi", "Base légale", "Durée"]}
            rows={[
              ["Pseudonyme, activité pratiquée, consentements", "Créer votre profil sans e-mail ni nom", "Consentement", "Jusqu’à la suppression du compte"],
              [
                "Sessions : spot, horaires, fréquentation, produits utilisés, tasse bue, pollutions vues, commentaire, conditions météo du moment",
                "Votre bilan et vos objectifs ; analyse de la qualité de l’eau par l’Espace Surfrider",
                "Consentement au partage, demandé à la création du profil",
                "Jusqu’à la suppression du compte",
              ],
              [
                "Suivi santé à J+1 et J+3 (symptômes, consultation d’un médecin)",
                "Relier l’exposition à l’eau aux otites, gastro-entérites et irritations",
                "Consentement explicite et séparé (donnée de santé, article 9 du RGPD)",
                "Jusqu’à la suppression du compte ou de votre accord",
              ],
              ["Signalements de pollution", "Prévenir les autres surfeurs, alimenter le niveau de risque du spot", "Consentement", "Jusqu’à la suppression du compte"],
              [
                "Comptes de l’Espace Surfrider : nom, e-mail, mot de passe haché",
                "Accès au tableau de bord et aux exports",
                "Intérêt légitime de l’éditeur",
                "Tant que le compte existe ; connexion de 12 h",
              ],
              ["Mesure d’audience : page visitée et jour", "Compter les visites, publiées sur la page Statistiques", "Exemptée de consentement : ni cookie, ni identifiant", "Totaux par jour, sans donnée personnelle"],
            ]}
          />
          <p>
            L’Espace Surfrider voit les sessions sans votre pseudonyme et n’exporte que des fichiers sans identifiant de surfeur. Personne d’autre n’accède à
            vos données, en dehors de nos hébergeurs qui les stockent pour nous.
          </p>
          <p>
            Données de santé : un service réel devrait les confier à un hébergeur certifié HDS. La version de la Nuit de l’Info ne l’est pas ; n’y décrivez pas
            d’informations médicales que vous ne voudriez pas voir stockées.
          </p>
        </LegalSection>

        <LegalSection id="cookies" title="Cookies et stockage sur votre appareil">
          <p>Aucun de ces éléments ne demande votre consentement : ils servent seulement à faire fonctionner le site, et aucun ne vous suit d’un site à l’autre.</p>
          <LegalTable
            head={["Nom", "Rôle", "Durée"]}
            rows={[
              ["Cookie es_uid", "Identifiant aléatoire de votre profil, illisible par les scripts", "1 an"],
              ["Cookie es_staff", "Connexion à l’Espace Surfrider", "12 heures"],
              ["Cookie es_demo", "Afficher ou masquer les données de démonstration dans l’Espace Surfrider", "30 jours"],
              ["Stockage local : theme", "Thème clair, sombre ou système", "Sur cet appareil"],
              ["Stockage local : es_active, es_finished, es_outbox", "Chronomètre en cours, fiche à remplir, fiches en attente de réseau", "Jusqu’à l’envoi"],
              ["Stockage local : es_last_prefs", "Activité et produits de votre dernière fiche", "Sur cet appareil"],
              ["Stockage local : es_audience_off", "Votre refus de la mesure d’audience", "Sur cet appareil"],
            ]}
          />
        </LegalSection>

        <LegalSection id="tiers" title="Services tiers">
          <ul className="list-disc pl-5">
            <li>
              <strong>Carte</strong> : votre navigateur télécharge les tuiles depuis OpenStreetMap, qui reçoit votre adresse IP (
              <a href="https://osmfoundation.org/wiki/Privacy_Policy">politique de confidentialité d’OpenStreetMap</a>). Seule la page Carte le fait.
            </li>
            <li>
              <strong>Météo</strong> : notre serveur interroge Open-Meteo avec les coordonnées des spots, jamais avec les vôtres.
            </li>
            <li>
              <strong>Position</strong> : si vous l’autorisez, elle sert seulement dans votre navigateur à proposer le spot le plus proche ; elle n’est jamais
              envoyée.
            </li>
            <li>
              <strong>Partage</strong> : les boutons de partage sont de simples liens. Aucun script de réseau social n’est chargé ; le réseau choisi ne reçoit
              rien tant que vous ne cliquez pas.
            </li>
          </ul>
        </LegalSection>

        <LegalSection id="audience" title="Mesure d’audience">
          <p>
            Nous comptons les pages vues par jour sur notre propre serveur, sans cookie, sans identifiant et sans adresse IP. Les totaux sont publics sur la page{" "}
            <Link href="/statistiques">Statistiques</Link>. Vous pouvez vous y opposer pour cet appareil :
          </p>
          <div className="panel w-fit p-4">
            <AudienceOptOut />
          </div>
        </LegalSection>

        <LegalSection id="droits" title="Vos droits">
          <ul className="list-disc pl-5">
            <li>
              Accès et portabilité : <a href="/api/me/export">télécharger toutes mes données</a> (fichier JSON), aussi depuis <Link href="/moi">Mon espace</Link>.
            </li>
            <li>Rectification et retrait du consentement santé : dans Mon espace.</li>
            <li>Effacement : « Supprimer mes données » dans Mon espace efface le profil, les sessions et les signalements.</li>
            <li>
              Réclamation : auprès de la <a href="https://www.cnil.fr/fr/plaintes">CNIL</a>.
            </li>
          </ul>
        </LegalSection>

        <LegalSection id="securite" title="Sécurité">
          <p>
            Cookies inaccessibles aux scripts, mots de passe de l’Espace Surfrider hachés (scrypt), sessions stockées sous forme d’empreinte, verrouillage après
            5 essais ratés, données de démonstration marquées et séparées des vraies.
          </p>
        </LegalSection>
      </div>
    </PageShell>
  );
}
