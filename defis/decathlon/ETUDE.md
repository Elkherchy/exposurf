# Étude — Vestiaire, la fiche produit Caméléon d’Écume

Mise à jour : 3 décembre 2026. Les propositions sont distinguées de ce qui est développé : à cette date, **rien n’est encore codé**. Sources dans [SOURCES.md](SOURCES.md), audit des JSON dans [DONNEES.md](DONNEES.md).

## 1. Comprendre le défi

Decathlon Digital demande une sous-page « description de produit » qui change d’interface, de discours et de fonctions selon l’article. L’exemple est volontairement extrême : un lot de chaussettes à 3,99 € et un vélo gravel à 1 149,99 € ne doivent plus partager le même gabarit. La page doit s’intégrer « de la manière la plus naturelle possible » au sujet national.

Quatre niveaux guident le classement du jury Decathlon :

| Niveau | Attendu | Statut |
| --- | --- | --- |
| 1 | Interface à géométrie variable : lots et résistance pour la chaussette, géométrie, composants et atelier pour le vélo | Obligatoire |
| 2 | Créativité UX et écosystème : tailles, accessoires, seconde vie, réparabilité, mise en situation | Pour gagner |
| 3 | Accessibilité : clavier, contrastes, sémantique, lecture épurée, synthèse audio, typographie | Bonus |
| 4 | IA contextuelle : vulgarisation ou fiche experte selon le niveau, tri des avis, « au-delà du simple chatbot » | Bonus |

La fiche officielle ne publie ni barème, ni format de rendu, ni date limite propre au défi. Le jury est composé de développeurs d’un service qui travaille en React, Node, Java et microservices : il regardera la qualité du moteur autant que l’effet visuel.

**Ce qui fera la différence** : prouver que la page se transforme à partir des **données**, pas d’un `if (produit === "vélo")`. Un troisième produit ajouté au JSON doit trouver tout seul sa bonne forme.

## 2. Intégrer la fiche dans Écume sans forcer

Écume répond à deux questions : « l’eau est-elle sûre aujourd’hui ? » avant la session, et « comment s’est passée la session ? » après. Il manque une troisième question, que tout surfeur se pose : **« avec quoi j’y vais ? »**. Vestiaire y répond.

| Point d’entrée dans Écume | Ce que Vestiaire reçoit | Exemple |
| --- | --- | --- |
| Page d’un spot : « S’équiper pour aujourd’hui » | Température de l’eau, vent, UV, pluie sur 72 h | Eau à 14 °C à Hossegor : combinaison 4/3 et chaussons |
| Page d’un spot : « Y aller à vélo » | Spot côtier, pluie récente, distance si la géolocalisation est acceptée | Le gravel, avec le conseil de rinçage en milieu salin tiré de sa propre fiche |
| Fiche de session : « Matériel utilisé » | Produits cochés par le surfeur | Rappel d’entretien après la session (rinçage à l’eau douce) |
| Page « Moi » : « Mon matériel » | Matériel déclaré, date d’achat | Rappels de révision, garantie restante, revente en Seconde Vie |
| Catalogue `/vestiaire` | Aucun contexte | La fiche reste complète et utilisable seule |

Les chaussettes de tennis ne deviennent pas un produit de surf : elles restent l’exemple du **produit simple**, et la page le traite comme tel. Le vélo gravel trouve un lien réel avec Écume : sa propre fiche demande un lavage après chaque usage en milieu salin, et les spots d’Écume sont tous sur la côte. Les produits Olaian ajoutés montrent le troisième cas, celui où **le milieu choisit l’équipement**.

Le contexte de spot est facultatif. Sans lui, la fiche fonctionne comme une fiche e-commerce normale.

## 3. Le concept : trois formes de page, choisies par les données

Le moteur Caméléon calcule pour chaque produit un **score d’engagement** et une **dépendance au milieu**, puis compose la page à partir de modules.

| Forme | Pour quel produit | Promesse | Exemple |
| --- | --- | --- | --- |
| **Express** | Achat simple, peu cher, peu de caractéristiques | Décider en 10 secondes, sur un seul écran | Chaussettes RS 100 |
| **Expert** | Achat engageant, technique, long à amortir | Explorer, se projeter, être rassuré | Vélo gravel GRVL AF |
| **Conditions** | Équipement dont le bon choix dépend de l’eau ou de la météo | « Pour ce spot, aujourd’hui, voici ce qu’il faut » | Combinaison Olaian, chaussons |

**Score d’engagement (0 à 100)**, calculé à l’import et expliqué sur la page (« Pourquoi cette page est-elle courte ? ») :

| Signal | Poids | Chaussettes | Vélo |
| --- | ---: | ---: | ---: |
| Prix (échelle logarithmique de 1 € à 3 000 €) | 35 | 6 | 31 |
| Richesse technique (blocs de fonctionnalités, caractéristiques utiles) | 20 | 3 | 20 |
| Niveau de pratique (débutant → confirmé → expert) | 15 | 0 | 10 |
| Sécurité (limite d’usage, notice) | 15 | 0 | 15 |
| Durée d’engagement (garantie, pièces, révision) | 15 | 2 | 15 |
| **Total** | 100 | **≈ 11 → Express** | **≈ 91 → Expert** |

Les seuils : Express sous 35, Expert au-dessus de 65, une forme intermédiaire « Équilibre » entre les deux. La dépendance au milieu vient de la nature du produit (combinaison, chaussons, gants, cagoule, top anti-UV) ou d’une caractéristique « température de l’eau » ; elle ajoute les modules Conditions quelle que soit la forme.

Les valeurs du tableau sont des estimations de conception : elles seront recalculées par le code et figées par un test.

## 4. Niveau 1 — Ce qui change concrètement

| Élément | Express (chaussettes) | Expert (vélo) |
| --- | --- | --- |
| Haut de page | Photo, nom, **1,33 € la paire**, note 4,76 sur 6 927 avis | Grande image, accroche « En quête de liberté et de nature ? », prix barré avec date de fin réelle |
| Choix principal | Lot de 3, 6 ou 9 paires, couleurs avec disponibilité par canal | Taille calculée depuis la hauteur, puis tout le reste s’adapte à cette taille |
| Taille | « Vous chaussez du 41 → 39/42 » | Calculateur avec règle « entre deux tailles, prenez la plus petite » tirée de la fiche |
| Preuves | Talon et pointe renforcés, bouclette, tests d’abrasion et de lavages répétés | Composants détaillés, tests ISO 4210, géométrie de la taille choisie |
| Exploration | Aucune : tout tient sur un écran | Vue éclatée du vélo, points cliquables : transmission, freins, roues, pneus, cockpit, selle |
| Usage | Lavage 40 °C, « combien de matchs ? » | Pression des pneus selon terrain et poids, charge maximale, compatibilité pneus 35–50 mm |
| Atelier | Sans objet | Magasins avec stock, révision conseillée, prise de rendez-vous atelier |
| Durée de vie | Garantie 1 an | Cadre garanti à vie, fourche 5 ans, Passeport Vélo, reprise Seconde Vie |
| Achat | Bouton fixe « Ajouter » en un geste | Récapitulatif « votre configuration » avant l’ajout |
| Ton | Phrases courtes, aucun jargon | Vocabulaire technique, chaque terme ayant une définition au survol ou au focus |
| Longueur | Un écran sur téléphone | Sections avec sommaire fixe |

Le discours change aussi : « Talon renforcé : elles tiennent les appuis répétés » pour les chaussettes ; « Mono-plateau 40 dents et cassette 11-44 : un développement court pour les montées chargées » pour le vélo, en mode expert.

## 5. Niveau 2 — L’écosystème sportif

**Guide des tailles intelligent.** Chaussettes : pointure. Vélo : hauteur, puis entrejambe facultatif ; le résultat affiche la largeur de cintre, la potence, la manivelle et la tige de selle de cette taille, extraites du texte de la fiche. XXL est signalé sans plage publiée. Combinaison : taille, poids et tour de poitrine, d’après le guide de la fiche.

**Accessoires contextuels.** Les recommandations sortent des données, pas d’une liste figée : la fiche du vélo cite elle-même des pédales automatiques, des valves et un liquide tubeless (références 8551979, 8363393) et des protections de cadre (8486947). Écume ajoute le contexte : sacoches si le parcours dépasse 50 km, éclairage si la session finit après le coucher du soleil, chaussons si l’eau passe sous 15 °C.

**Seconde vie et réparabilité.** Bloc « Ce produit dans 5 ans » : garantie et exceptions, pièces détachées (`sparePartsUrl`), Passeport Vélo (pièces compatibles, carnet d’entretien, identification antivol, revente), reprise des vélos hors carbone, vélos reconditionnés garantis 2 ans. Pour la combinaison : réparation des coutures, rinçage à l’eau douce, séchage à l’ombre.

**Mise en situation.** Le fond et les conseils reflètent le spot choisi : pluie sur 72 h, chemins boueux, pression basse ; eau à 14 °C, combinaison 4/3 et chaussons. Un mode « J’y vais » assemble le sac : vélo, combinaison, chaussons, chaussettes sèches pour le retour.

## 6. Niveau 3 — Accessibilité augmentée

Base visée : WCAG 2.2 niveau AA, à vérifier par une recette, sans déclarer de conformité non mesurée.

- Structure : un seul `h1`, sections titrées, sommaire en `nav`, tableaux avec `caption` et en-têtes, prix en `<data>`.
- Clavier : chaque point de la vue éclatée est un bouton, doublé d’une liste ; le calculateur de taille est un vrai formulaire ; le focus reste visible et n’est jamais masqué par le bouton d’achat fixe (critère 2.4.11).
- Annonces : le résultat d’un calcul de taille est annoncé une fois en `aria-live="polite"`.
- Couleurs : le nom de la couleur est toujours écrit ; contrastes du thème d’Écume vérifiés en clair et en sombre ; cibles d’au moins 24 px.
- **Modes adaptatifs** mémorisés localement : lecture épurée (5 informations essentielles, sans image décorative ni animation), facile à lire, taille du texte jusqu’à 200 %, interlignage et espacement, police très lisible, mouvements réduits.
- **Écoute** : un résumé de 30 secondes par produit et par niveau, lu par la synthèse vocale du navigateur, avec pause et vitesse.

## 7. Niveau 4 — Une IA qui transforme la page, pas un chatbot

Le modèle de langage intervient à quatre endroits, toujours avec une sortie structurée validée, jamais comme fenêtre de discussion.

1. **Trois niveaux de discours.** Débutant, pratiquant, expert. Pour chaque produit, l’IA produit un titre, des bénéfices, des points d’attention, un glossaire et un script audio. Chaque phrase porte les champs de la fiche dont elle provient.
2. **Vérification des chiffres.** Avant l’enregistrement, un contrôle automatique compare chaque nombre et chaque unité du texte produit avec les données de la fiche. Une phrase dont un chiffre est introuvable est retirée. La page affiche « Source : fiche Decathlon » au survol de chaque bénéfice.
3. **De l’intention à la page.** Le visiteur écrit ou dicte « 1 m 82, 78 kg, trois jours de bikepacking ». L’IA n’extrait que des paramètres (taille, poids, usage, durée) ; le code calcule ensuite la taille L, la charge restante sous 110 kg, la pression conseillée et les sacoches. Sans clé d’API, une extraction par expressions régulières prend le relais.
4. **Avis triés pour vous.** Chaque avis est classé par aspect (taille, confort, durabilité, montage), sentiment et profil de l’auteur. La page montre d’abord les avis de personnes proches du visiteur, puis un résumé par aspect avec les effectifs. Les avis négatifs ne sont jamais masqués, et un lien explique l’ordre.

Les générations sont faites **à l’import** et enregistrées dans MongoDB : la page s’affiche sans attendre l’IA et sans clé d’API au moment de la démonstration. Seule l’extraction d’intention est appelée en direct.

**Le problème des avis.** Les JSON ne contiennent aucun texte d’avis. Deux options : récupérer de vrais avis Decathlon, ce qui suppose une source autorisée qui n’est pas fournie ; ou rédiger un petit corpus de démonstration, marqué `demo: true` et signalé sur la page. Nous retenons la seconde, avec un pipeline prêt pour de vrais avis.

Le niveau de l’utilisateur se choisit en un geste et peut être proposé à partir de son historique dans Écume (nombre de sessions). Il reste stocké sur l’appareil.

## 8. Données personnelles et honnêteté

- Taille, poids et niveau restent dans le navigateur. Seule la phrase d’intention part vers l’API, après un avertissement visible ; la page propose de ne pas l’envoyer.
- Aucune donnée de santé d’Écume n’est utilisée pour recommander un produit.
- Les produits de démonstration, les avis rédigés et les estimations (pression, épaisseur) sont signalés comme tels.
- Pas de faux compte à rebours, pas de stock inventé, pas de prix barré trompeur : la promotion s’arrête à sa date réelle.
- Vestiaire n’est pas une boutique Decathlon : il n’y a pas de paiement. « Voir sur decathlon.fr » ouvre la fiche officielle.

## 9. Risques

| Risque | Parade |
| --- | --- |
| Le défi mange le temps du sujet national | Budget de 6 h, version minimale de 3 h décrite dans [PLAN-ET-DEMO.md](PLAN-ET-DEMO.md) |
| Moteur trop codé en dur | Test : ajouter un JSON de chaussons sans toucher au code et vérifier la forme obtenue |
| Hallucination de l’IA | Sortie structurée, vérification des chiffres, génération relue à l’import |
| Pas de clé d’API le jour de la démo | Contenus pré-générés en base, repli par règles |
| Images distantes lentes ou bloquées | `next/image` avec domaine autorisé et taille fixe |
| Démonstration noyée dans Écume | Lien direct `/vestiaire` et mode jury qui accepte un JSON collé |
