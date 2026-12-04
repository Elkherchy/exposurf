# Decathlon — La Description Produit Caméléon

**Écume · Vestiaire · Étude du 3 décembre 2026.**

[Fiche officielle](https://www.nuitdelinfo.com/defis/01a1d3ab-7a58-7620-8e3b-b460b643ae18) · Decathlon Digital · hub IUT du Littoral Côte d’Opale · Développement et sport.

## Ce qui est demandé

Une sous-page « description de produit », intégrée au sujet national, qui change d’interface, de discours et de fonctions selon l’article : un lot de chaussettes et un vélo gravel Van Rysel ne partagent plus le même gabarit. Base fournie : deux JSON du catalogue Decathlon, que l’on peut enrichir. Quatre niveaux : géométrie variable (obligatoire), écosystème sportif, accessibilité augmentée (bonus), IA contextuelle (bonus). Aucun barème ni format de rendu publié.

## Ce qu’Écume livrera

**Vestiaire** répond à la question qui manquait à Écume : « avec quoi j’y vais ? ». Un moteur Caméléon lit les données de chaque produit (prix, technicité, niveau, sécurité, garantie, dépendance au milieu) et compose l’une de trois formes de page :

- **Express** pour les chaussettes : un écran, prix à la paire, lots, pointure, ajout en un geste.
- **Expert** pour le vélo : taille calculée, géométrie de cette taille, vue éclatée des composants, charge et pression, stock et atelier, garantie à vie du cadre et Seconde Vie.
- **Conditions** pour le matériel de surf ajouté : la température de l’eau du spot choisit l’épaisseur de la combinaison.

S’y ajoutent des modes de lecture (épurée, facile à lire, écoute, typographie) et une IA qui réécrit la fiche par niveau en vérifiant chaque chiffre, trie les avis et transforme une phrase (« 1 m 82, trois jours de bikepacking ») en réglages de page.

## Le dossier

| Document | Contenu |
| --- | --- |
| [ETUDE.md](ETUDE.md) | Compréhension du défi, intégration dans Écume, formes de page, niveaux 1 à 4, risques |
| [DONNEES.md](DONNEES.md) | Audit des deux JSON : signaux utiles, 16 anomalies et leur règle d’affichage |
| [IDEES.md](IDEES.md) | **149 idées** en 18 thèmes, avec niveau, priorité et effort |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Produit normalisé, modules, contexte, IA, API et tests |
| [PLAN-ET-DEMO.md](PLAN-ET-DEMO.md) | Ordre de travail sur 6 h, version minimale de 3 h, démonstration de 3 minutes, recette |
| [SOURCES.md](SOURCES.md) | Sources officielles consultées |

Données fournies copiées dans [`data/decathlon/`](../../data/decathlon/).

## État

**Vestiaire est intégré au sujet principal Écume**, depuis le lien « Vestiaire » de l’en-tête, du menu mobile et du pied de page.

- Accès intégré : [ecume.siraj-ai.com/vestiaire](https://ecume.siraj-ai.com/vestiaire).
- Application autonome : [vestiaire.siraj-ai.com](https://vestiaire.siraj-ai.com/).
- Détails de l’intégration et recette : [INTEGRATION.md](INTEGRATION.md).

Le code du moteur Caméléon reste dans `~/Desktop/nuit/decathlon` (Next.js, port 3001). La webview d’Écume affiche cette application dans un cadre responsive, sans recopier ses pages ni ses données. Vestiaire lit les conditions des spots par l’API publique d’Écume (`/api/conditions`, `/api/spots`) et fonctionne sans elle. Ses routes sont `/produit/[slug]`, `/comparer` et `/jury`.

Fait : niveaux 1 à 3 (moteur à score, formes Express / Expert / Conditions, contexte du spot, vue éclatée, taille et pression, mode jury, confort de lecture, glossaire, lecture à voix haute). Pas encore fait : niveau 4 (textes générés par Claude) et produits Olaian pour la forme Conditions.
