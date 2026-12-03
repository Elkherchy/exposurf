# Plan de la nuit et démonstration

Budget conseillé : **6 h de développement**, sans prendre sur le sujet national. Si le temps manque, s’arrêter après l’étape 3 : le niveau 1 est validé et présentable.

## 1. Ordre de travail

| Étape | Contenu | Durée | Niveau validé |
| --- | --- | ---: | --- |
| 1 | Copier les JSON, `normaliser.ts`, `extraire.ts` et leurs tests ; import dans MongoDB | 1 h | — |
| 2 | Score, formes, registre de modules, route `/vestiaire/[slug]` | 1 h | — |
| 3 | Modules Express (lots, pointure, bénéfices, avis) et Expert (taille, géométrie, composants, stock, durée de vie) | 1 h | **N1** |
| 4 | Vue éclatée, charge et pression, Seconde Vie, accessoires expliqués, carte sur la page d’un spot | 1 h | **N2** |
| 5 | Lecture épurée, taille du texte, écoute, glossaire, recette clavier et axe | 45 min | **N3** |
| 6 | Textes par niveau pré-générés et vérifiés, avis de démonstration classés, intention → page | 1 h 15 | **N4** |
| 7 | Captures, explication des choix, ligne d’état dans `defis/README.md` | 30 min | Rendu |

Les produits Olaian (forme Conditions) se placent entre les étapes 4 et 5 s’il reste du temps : ils sont la meilleure preuve que le moteur n’est pas codé en dur.

## 2. Version minimale (3 h)

Import et normalisation, score, deux formes, modules Express et Expert sans vue éclatée, guide des tailles, prix et promotion corrects, bloc durée de vie, navigation clavier et lecture épurée. Pas d’IA : les textes par règles suffisent à montrer la différence de discours.

## 3. Démonstration au jury (3 minutes)

1. **Le problème** (15 s) : les deux fiches côte à côte. La chaussette tient sur un écran ; le vélo s’ouvre sur la taille.
2. **Express** (30 s) : pointure 41 → 39/42, lot de 6 paires, 1,33 € la paire, ajout en un geste.
3. **Expert** (60 s) : « 1 m 82 » → taille L ; le cintre passe à 440 mm, la potence à 90 mm ; clic sur la transmission ; magasins avec stock en L ; garantie à vie du cadre et Passeport Vélo.
4. **Le moteur** (30 s) : « Pourquoi cette page est-elle courte ? » montre le score. Puis le mode jury : un JSON de chaussons néoprène collé devient une page Conditions, sans une ligne de code.
5. **Écume** (20 s) : depuis La Gravière, eau à 14 °C : la combinaison 4/3 et les chaussons sont conseillés ; le vélo rappelle le rinçage après un usage en milieu salin.
6. **Accessibilité et IA** (25 s) : lecture épurée, écoute du résumé, passage débutant → expert, avis « de personnes comme vous ».

## 4. Recette avant le rendu

| Vérification | Comment | Résultat |
| --- | --- | --- |
| Tests d’extraction et de score | `npm test` | à remplir |
| Types et lint | `npm run typecheck`, `npm run lint` | à remplir |
| Build de production | `npm run build` | à remplir |
| Parcours clavier complet des deux fiches | Tab, Maj+Tab, Entrée, Espace, Échap | à remplir |
| Lecteur d’écran | VoiceOver sur Safari, titres, tableaux, annonce de taille | à remplir |
| Contrastes et erreurs automatiques | axe DevTools, thème clair et sombre | à remplir |
| Téléphone | 375 px de large, chaussettes sans défilement avant le bouton | à remplir |
| Sans clé d’API | variable vide, la page s’affiche avec les textes par règles | à remplir |
| Données | promotion, XXL, impact carbone, modèles inactifs | à remplir |

Ne présenter comme livré que ce qui a été vérifié dans ce tableau.

## 5. Questions ouvertes

- Le format de rendu du défi (lien, vidéo, dépôt) n’est pas publié sur la fiche : à vérifier auprès du hub IUT du Littoral Côte d’Opale ou sur la plateforme de rendu.
- Clé d’API Anthropic disponible pour la nuit ? Sinon, niveau 4 en démonstration par règles et contenus pré-générés.
- Qui de l’équipe prend ce défi, en parallèle des autres défis et du sujet national ?
