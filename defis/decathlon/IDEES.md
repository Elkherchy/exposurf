# Toutes les idées — défi Decathlon

**Niveau** : N1 à N4, les niveaux de l’énoncé ; « É » = intégration à Écume (thème national).
**Priorité** : P0 = indispensable pour valider le niveau 1 et présenter · P1 = ce qui peut faire gagner · P2 = bonus si le temps le permet.
**Effort** : S = moins d’1 h · M = 1 à 2 h · L = plus de 2 h.

La version minimale (toutes les P0) tient en 3 h environ. Les P1 ajoutent environ 3 h.

## A. Le moteur Caméléon

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Import des JSON Decathlon dans MongoDB, normalisés dans un type `ProduitVestiaire` | N1 | P0 | M |
| Extraction des tableaux cachés dans le texte du vélo : plages de taille, cintre, potence, manivelle, tige de selle, poids par taille, pression | N1 | P0 | M |
| Score d’engagement calculé à partir de 5 signaux (prix, technicité, niveau, sécurité, durée d’engagement) | N1 | P0 | S |
| Trois formes de page : Express, Équilibre, Expert ; modules Conditions ajoutés selon le milieu | N1 | P0 | M |
| Registre de modules : chacun déclare les champs dont il a besoin et sa pertinence | N1 | P0 | M |
| Encadré « Pourquoi cette page est-elle courte ? » qui montre le calcul du score | N1 | P1 | S |
| Test : un JSON ajouté sans modifier le code trouve sa forme (chaussons → Conditions) | N1 | P0 | S |
| Mode jury : coller ou déposer un JSON au format Decathlon et voir la page se composer | N1 | P1 | M |
| Curseur « simuler le prix / le niveau » qui fait basculer la page en direct, pour la démonstration | N1 | P2 | S |
| Thème qui change avec la forme : aéré et vif en Express, dense et précis en Expert, océanique en Conditions | N1 | P1 | S |
| Transition animée entre deux produits (les modules qui disparaissent se replient) | N1 | P2 | M |
| Filtrage automatique des caractéristiques « non concerné » | N1 | P0 | S |

## B. Page Express — chaussettes

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Tout sur un écran de téléphone : photo, prix à la paire, note, taille, lot, bouton | N1 | P0 | M |
| Sélecteur de lots 3 / 6 / 9 paires avec total et prix à la paire | N1 | P0 | S |
| Taille par pointure : « Vous chaussez du 41 → 39/42 » | N1 | P0 | S |
| Couleurs avec disponibilité par canal (« en magasin seulement ») | N1 | P0 | S |
| Trois bénéfices en icônes : talon et pointe renforcés, bouclette anti-irritation, maintien | N1 | P0 | S |
| Bloc résistance : tests d’abrasion, de vieillissement et de lavages répétés, garantie 1 an | N1 | P0 | S |
| Note mise en avant : 4,76 / 5 sur 6 927 avis | N1 | P0 | S |
| Bouton d’ajout fixe en bas, en un geste | N1 | P0 | S |
| Rachat rapide : « mes chaussettes habituelles, même taille » mémorisé localement | N2 | P2 | S |
| Rappel « à remplacer quand le talon s’amincit » avec illustration d’usure | N2 | P2 | S |
| Sports compatibles en étiquettes : tennis, padel, badminton, pelote basque… | N2 | P1 | S |
| Conseil de lavage en une ligne : 40 °C, à l’envers, filet | N2 | P1 | S |

## C. Page Expert — vélo gravel

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Grande image et accroche ; prix barré avec date de fin réelle de la promotion | N1 | P0 | S |
| Calculateur de taille (hauteur, entrejambe facultatif) | N1 | P0 | M |
| Toute la page se règle sur la taille choisie : cintre, potence, manivelle, tige de selle, poids | N1 | P0 | M |
| Vue éclatée du vélo en SVG avec points cliquables : transmission, freins, roues, pneus, cockpit, selle, cadre, fourche | N1 | P0 | L |
| Fiche composants en tableau, groupée et repliable | N1 | P0 | S |
| Sommaire fixe des sections | N1 | P0 | S |
| Calculateur de charge : cycliste + équipement ≤ 110 kg | N1 | P1 | S |
| Pression conseillée selon le poids et le terrain, dans la plage 2,5–3,5 bar de la fiche (estimation signalée) | N2 | P1 | S |
| Compatibilité pneus 35 à 50 mm, garde-boue, porte-bagages, inserts de fourche | N1 | P1 | S |
| Contenu de la boîte en liste à cocher | N1 | P1 | S |
| Disponibilité par magasin et par taille, avec atelier et retrait | N1 | P0 | M |
| Prise de rendez-vous atelier : lien vers le service Decathlon | N1 | P1 | S |
| Notice PDF et tests ISO 4210 | N1 | P1 | S |
| Comparaison avec la taille voisine (« entre deux tailles, la plus petite est plus maniable ») | N2 | P1 | S |
| Coût sur 3 ans : prix, deux révisions par an, consommables, valeur de reprise | N2 | P2 | M |
| Récapitulatif « votre configuration » avant ajout | N1 | P1 | S |
| Développement des 12 vitesses (40 × 11 à 44 dents) en graphique pour l’expert | N4 | P2 | M |

## D. Page Conditions — produits de surf ajoutés

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Ajouter une combinaison Olaian 4/3 et des chaussons néoprène au même format JSON | N1 | P1 | M |
| Bandeau « Aujourd’hui à La Gravière : eau 14 °C » avec l’épaisseur conseillée | É | P1 | S |
| Table température → épaisseur du guide Decathlon (moins de 12 °C : 5/4 et cagoule ; 12–17 : 4/3 ou 5/4…) | N2 | P1 | S |
| Avertissement quand le produit ne convient pas à l’eau du jour (« trop fine pour 11 °C ») | N2 | P1 | S |
| Sélecteur de spot sur la fiche : changer de spot recalcule le conseil | É | P1 | S |
| Mois de l’année où cette combinaison suffit au spot préféré (historique de température) | N2 | P2 | L |
| Top anti-UV mis en avant quand l’indice UV dépasse 6 | N2 | P2 | S |
| Entretien après la session : rinçage à l’eau douce, séchage à l’ombre, sur cintre large | N2 | P1 | S |

## E. Intégration dans Écume

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Section `/vestiaire` dans la navigation, avec les produits | É | P0 | S |
| Carte « S’équiper pour aujourd’hui » sur la page d’un spot | É | P1 | M |
| Carte « Y aller à vélo » quand le spot est proche (géolocalisation acceptée) | É | P2 | M |
| Le conseil « milieu salin » de la fiche du vélo affiché quand on vient d’un spot | É | P1 | S |
| Fiche de session : « matériel utilisé », puis rappel d’entretien | É | P2 | M |
| « Mon matériel » dans la page Moi : garantie, révision, revente | É | P2 | L |
| Le niveau proposé selon le nombre de sessions déclarées dans Écume | É | P2 | S |
| Le sac « J’y vais » : vélo, combinaison, chaussons, chaussettes sèches pour le retour | É | P2 | M |
| La mascotte d’Écume commente la fiche (eau froide, chaussons conseillés) | É | P2 | S |

## F. Guide des tailles intelligent

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Un guide adapté au type de taille détecté : pointure, taille corporelle, tour de poitrine | N2 | P0 | M |
| Mesures mémorisées sur l’appareil, réutilisées d’une fiche à l’autre | N2 | P1 | S |
| Schéma « comment mesurer son entrejambe » accessible (texte + image) | N2 | P1 | S |
| Signalement d’une taille sans plage publiée (XXL du vélo) | N2 | P0 | S |
| Indice de confiance de la recommandation (au milieu de la plage ou en limite) | N2 | P1 | S |
| Correction par les avis : « taille petit » fréquent → conseil ajusté, avec l’effectif | N4 | P2 | M |
| Silhouette à l’échelle sur le vélo à la taille choisie | N2 | P2 | L |

## G. Accessoires et recommandations contextuelles

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Accessoires cités par la fiche elle-même : pédales automatiques, valves et liquide tubeless, protections de cadre | N2 | P1 | S |
| Règles de contexte : sacoches si bikepacking, éclairage si retour de nuit, chaussons sous 15 °C | N2 | P1 | M |
| « Souvent ensemble » pour les produits simples, sans détourner l’attention | N2 | P2 | S |
| Explication de chaque recommandation (« parce que l’eau est à 13 °C ») | N2 | P1 | S |
| Aucun accessoire inutile : pas de recommandation sans raison affichée | N2 | P0 | S |

## H. Seconde vie, réparabilité, entretien

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Bloc « Ce produit dans 5 ans » : garanties détaillées, pièces, atelier | N2 | P0 | M |
| Garantie à vie du cadre, 5 ans pour la fourche carbone, 2 ans pour le reste, avec conditions | N2 | P0 | S |
| Passeport Vélo : pièces compatibles, carnet d’entretien, identification antivol, revente | N2 | P1 | S |
| Reprise Seconde Vie (hors cadres carbone) et vélos reconditionnés garantis 2 ans | N2 | P1 | S |
| Lien vers les pièces détachées du modèle (`sparePartsUrl`) | N2 | P1 | S |
| Calendrier d’entretien du vélo : avant chaque sortie, après la boue, deux révisions par an | N2 | P1 | S |
| Rappels d’entretien exportables en `.ics` | N2 | P2 | S |
| Tutoriels de réglage de base (pression, freins) en étapes accessibles | N2 | P2 | M |
| Impact carbone affiché seulement quand la donnée est cohérente | N2 | P0 | S |
| Microfibres : conseil de lavage pour les textiles synthétiques (sujet cher à Surfrider), sourcé | É | P2 | S |

## I. Mise en situation terrain

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Fond de page qui reflète la météo du spot : pluie récente, chemin boueux, soleil | N2 | P1 | M |
| Sélecteur de terrain pour le vélo : route, gravier, boue, sable, et conseils associés | N2 | P1 | M |
| Scénarios : « sortie de 2 h », « 3 jours de bikepacking », « aller au spot avec la planche » | N2 | P1 | M |
| Carte d’un itinéraire côtier vers les spots, pour le gravel (OpenStreetMap, déjà dans Écume) | N2 | P2 | L |
| Avant / après : chaussette neuve et usée pour expliquer la bouclette | N2 | P2 | S |

## J. Prix, stock, retrait

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Prix barré seulement avec `previousPrice`, jamais le prix « initial » de 1 500 € | N1 | P0 | S |
| Promotion masquée après sa date de fin | N1 | P0 | S |
| Date de fraîcheur des données affichée (« données du 16 novembre ») | N1 | P0 | S |
| Retrait gratuit en 48 h ou livraison, avec les frais réels | N1 | P1 | S |
| Magasins proches d’un spot avec stock par taille | N1 | P1 | M |
| Modèles inactifs présentés comme « magasin seulement » ou « fin de série » | N1 | P0 | S |
| « Voir sur decathlon.fr » : pas de faux panier, pas de paiement | N1 | P0 | S |

## K. Accessibilité de base

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Titres hiérarchisés, `main`, `nav`, sections nommées | N3 | P0 | S |
| Navigation clavier complète, lien d’évitement, focus visible | N3 | P0 | S |
| Vue éclatée doublée d’une liste ; points cliquables en boutons | N3 | P0 | S |
| Tableaux avec `caption` et en-têtes | N3 | P0 | S |
| Résultat de taille annoncé une fois (`aria-live="polite"`) | N3 | P0 | S |
| Le bouton fixe ne masque jamais l’élément qui a le focus | N3 | P1 | S |
| Textes alternatifs des photos produit | N3 | P0 | M |
| Noms de couleurs écrits, jamais seulement une pastille | N3 | P0 | S |
| Unités en abréviations expliquées (mm, bar, Wh) | N3 | P1 | S |
| Contrastes vérifiés en clair et en sombre, cibles d’au moins 24 px | N3 | P0 | S |
| Recette au lecteur d’écran (VoiceOver) et avec axe, résultats joints | N3 | P1 | M |

## L. Modes adaptatifs

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Lecture épurée : 5 informations, une colonne, aucune animation | N3 | P0 | M |
| Facile à lire : phrases courtes, un mot difficile expliqué à chaque fois | N3 | P1 | M |
| Écouter la fiche : résumé de 30 s par la synthèse vocale du navigateur, pause, vitesse | N3 | P1 | S |
| Taille du texte jusqu’à 200 %, interlignage, espacement | N3 | P0 | S |
| Police très lisible au choix | N3 | P1 | S |
| Mouvements réduits, respectant aussi le réglage du système | N3 | P0 | S |
| Glossaire au survol et au focus (flare, tubeless, centerlock, bouclette) | N3 | P1 | M |
| Réglages mémorisés et partagés par toutes les fiches | N3 | P0 | S |
| Panneau de réglages ouvert par un raccourci clavier documenté | N3 | P2 | S |

## M. IA — discours selon le niveau

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Trois versions par produit : débutant, pratiquant, expert | N4 | P1 | M |
| Sortie structurée validée par un schéma (titre, bénéfices, attention, glossaire, script audio) | N4 | P1 | S |
| Chaque bénéfice cite les champs de la fiche d’où il vient | N4 | P1 | S |
| Vérification automatique des chiffres et unités ; phrase retirée si un chiffre est introuvable | N4 | P1 | M |
| Génération à l’import, enregistrée en base ; aucune attente à l’affichage | N4 | P1 | S |
| Repli sans clé d’API : textes par règles à partir des champs | N4 | P0 | S |
| Version facile à lire générée puis relue | N4 | P2 | S |
| Textes alternatifs des photos proposés par l’IA puis relus | N4 | P2 | S |
| Script audio par niveau | N4 | P2 | S |
| Traduction anglaise de la fiche | N4 | P2 | M |

## N. IA — avis clients

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Corpus d’avis de démonstration, marqué `demo: true` et signalé sur la page | N4 | P1 | S |
| Classement de chaque avis par aspect, sentiment et profil de l’auteur | N4 | P1 | M |
| « Avis de personnes comme vous » en premier, selon le niveau et l’usage | N4 | P1 | S |
| Résumé par aspect avec effectifs : « taille : 12 avis, 9 positifs » | N4 | P1 | S |
| Avis négatifs toujours visibles ; lien « pourquoi cet ordre ? » | N4 | P0 | S |
| Questions fréquentes tirées des avis (« le XS convient-il à 1 m 58 ? ») | N4 | P2 | M |
| Détection des avis hors sujet (livraison, magasin) rangés à part | N4 | P2 | S |

## O. IA — de l’intention à la page

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Champ « Décrivez votre projet », écrit ou dicté (la dictée existe déjà dans Écume) | N4 | P1 | M |
| L’IA extrait seulement des paramètres ; le code calcule taille, charge, pression | N4 | P1 | S |
| La page se recompose : modules réordonnés, valeurs préremplies, accessoires du scénario | N4 | P1 | M |
| Extraction par expressions régulières hors ligne (« 1m82 », « 78 kg ») | N4 | P0 | S |
| Avertissement avant envoi, choix de ne rien envoyer | N4 | P0 | S |
| Comparaison guidée entre deux produits selon le projet décrit | N4 | P2 | L |

## P. Qualité des données et transparence

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Tests de l’extraction (tailles, poids, pression) sur les deux JSON | N1 | P0 | S |
| Rapport d’anomalies à l’import (impact carbone incohérent, XXL, poids multiples) | N1 | P1 | S |
| Page « D’où viennent ces informations ? » : champs utilisés, date, ajouts de l’équipe | N1 | P1 | S |
| Source au survol de chaque chiffre | N4 | P2 | M |
| API publique `/api/vestiaire/:id` documentée dans l’OpenAPI d’Écume | N1 | P1 | S |

## Q. Démonstration et rendu

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| Comparaison côte à côte chaussettes / vélo sur un écran | N1 | P0 | S |
| Scénario de démonstration en 3 minutes (voir le plan) | — | P0 | S |
| Captures téléphone et ordinateur dans le dossier | — | P0 | S |
| Vidéo courte si le format de rendu l’accepte | — | P1 | M |
| Explication des choix de conception d’une page | — | P0 | S |

## R. Effet « waouh » à doser

| Idée | Niv. | Prio | Effort |
| --- | :---: | :---: | :---: |
| La page « mue » à l’écran quand on passe de la chaussette au vélo, en respectant les mouvements réduits | N1 | P2 | M |
| Mode nuit du gravel : éclairage fourni mis en avant si le coucher de soleil approche | N2 | P2 | S |
| Le vélo de la vue éclatée prend la couleur réelle du modèle (beige crème #DECDBB) | N1 | P2 | S |
| Simulateur de montée : développement choisi, cadence, pente | N2 | P2 | L |
