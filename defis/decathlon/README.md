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

Étude terminée, **rien n’est encore codé**. Les routes citées (`/vestiaire`, `/vestiaire/[slug]`, `/vestiaire/jury`) sont des propositions.
