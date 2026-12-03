# Audit des données fournies

Dépôt : [Weamix/nuit_info_2026_decathlon_smart_description](https://github.com/Weamix/nuit_info_2026_decathlon_smart_description). Deux fichiers, chargés par Decathlon le 16 novembre 2026 (`freshness.loaderUpdateDate`) :

| Fichier | Produit | Taille |
| --- | --- | --- |
| `chaussettes.json` | Chaussettes de sport hautes RS 100, lot de 3 (supermodèle 300219) | 212 Ko |
| `velo.json` | Vélo gravel SRAM Apex 1x12v, GRVL AF Beige, Van Rysel (supermodèle 342976) | 159 Ko |

Une copie est rangée dans [`data/decathlon/`](../../data/decathlon/) pour le script d’import. Les deux fichiers suivent le même schéma (celui du catalogue Decathlon) : un **supermodèle** contient des **modèles** (couleurs), qui contiennent des **SKU** (tailles, prix, stock).

## 1. Ce que le schéma permet déjà de distinguer

C’est la matière première du moteur Caméléon : aucun de ces signaux ne demande de connaître le produit à l’avance.

| Signal | Chaussettes | Vélo | Ce que la page en fait |
| --- | --- | --- | --- |
| `skus[].price` | 3,99 € | 1 149,99 € (au lieu de 1 349,99 €) | Poids de la décision |
| `skus[].itemQuantity` / `pricePerUnit` | 3 paires, 1,33 € la paire | absent | Sélecteur de lots et prix à la paire |
| `functionalities` | 1 bloc | 14 blocs | Richesse technique |
| `structurationValues` « niveau de pratique » | débutant, tous niveaux | confirmé | Ton du discours |
| `parentProductNatureLabel` | HABILLEMENT | MATERIEL | Famille de modules |
| `sizeGroups[].label` | « taille de chaussure » (35 à 46) | « taille » (XS à XXL) | Type de guide des tailles |
| `usageRestriction` | absent | « Ne pas dépasser le poids maximal cycliste + équipement de 110 Kg » | Bloc sécurité et calculateur de charge |
| `notice` | absent | PDF multilingue | Lien vers la notice |
| `guarantee` | `"1"` | `"2\nGarantie à vie pour le cadre, 5 ans pour la fourche carbone, 2 ans pour la peinture et composants."` | Bloc durée de vie |
| `careSymbols` | lavage 40 °C, sèche-linge basse température | « Ne pas laver » (textile), entretien atelier | Module entretien |
| `storageAdv` | absent | « Pour une utilisation ou un stockage en milieu salin, prévoir un lavage systématique après chaque utilisation. » | Lien direct avec Écume (spots côtiers) |
| `reviews` | 4,76 / 5 sur 6 927 avis | 4,46 / 5 sur 137 avis | Preuve sociale ou avis d’experts |
| `sports` | 16 sports de raquette et de pelote | cyclotourisme, gravel | Contexte d’usage |
| `climateImpactKgCO2e` | présent (voir anomalie) | absent | Bloc impact, seulement si fiable |

## 2. Contenu exploitable par produit

**Chaussettes.** Accroche : « permet de débuter la pratique du tennis en toute confiance […] Vendues en lot de 3 paires ». Composition : 79 % coton, 18 % polyester, 2 % polyamide, 1 % élasthanne. Bénéfices : résistance au frottement (talon et pointe renforcés), limitation des irritations (bouclette), maintien (élasthanne). Tests de laboratoire : toxicologie, résistance aux UV, abrasion, vieillissement accéléré, lavages répétés. Tailles 35/38, 39/42, 43/46. Retrait magasin gratuit sous 48 h, livraison 4,99 €.

**Vélo.** Cadre aluminium 6061 double épaisseur (1 870 g en M), fourche carbone à pivot aluminium avec trois inserts par côté, transmission SRAM Apex 1x12 (plateau 40 dents, cassette 11-44), freins hydrauliques à disques 160 mm, roues tubeless ready (kit non fourni), pneus Hutchinson Touareg 700x45 (2,5 à 3,5 bar en chambre à air), passage de pneus jusqu’à 50 mm, compatible garde-boue et porte-bagages. Contenu de la boîte : pédales plates, cales de frein, sonnette, éclairage avant et arrière, clé dynamométrique, graisse. Promotion de −14 % du 31 octobre au 5 décembre 2026 à 23 h UTC. Livraison 19,99 € sous 48 h.

Le texte des `functionalities` du vélo contient des **tableaux cachés dans du texte libre** : plages de taille (XS 154–165 cm, S 165–173, M 173–180, L 180–188, XL 188–200), largeur de cintre, longueur de potence, longueur de manivelle, hauteur de tige de selle et poids par taille. L’import doit les extraire en données structurées : c’est ce qui permet d’afficher « votre vélo en taille L » au lieu d’un pavé.

## 3. Anomalies à traiter (et à montrer au jury)

Une fiche intelligente ne doit pas afficher une donnée fausse avec assurance. Chaque anomalie a une règle d’affichage.

| # | Constat | Règle d’affichage |
| --- | --- | --- |
| 1 | `description` (HTML) répète `designedFor` mot pour mot ; le vrai contenu est dans `functionalities` et `productBenefits`. | Construire la page depuis les champs structurés, jamais depuis `description`. |
| 2 | Impact carbone des chaussettes : `total` = 1,453 kg CO2e, mais la somme des postes = 0,494 kg (`production` vaut `"0"`). L’unité (paire ou lot) n’est pas précisée. | Afficher « donnée incomplète transmise par la fiche », pas de chiffre. |
| 3 | Le vélo n’a aucun champ d’impact. | « Non communiqué », jamais d’estimation inventée. |
| 4 | Le vélo a un SKU **XXL** (aucun magasin), mais le guide des tailles s’arrête à XL (200 cm). | « Pas de plage publiée pour XXL : essai en magasin conseillé. » |
| 5 | Trois poids pour le vélo : 10,5 kg (`structurationValues`), 10,88 kg en M (`productBenefits`), 11,3 kg (`communicationWeight`), plus 10,50 à 10,98 kg selon la taille. | Afficher le poids de la taille choisie, avec la source ; 11,3 kg désigne vraisemblablement le poids d’expédition, à confirmer. |
| 6 | Trois prix de référence pour le vélo : `price` 1 149,99 €, `previousPrice` 1 349,99 €, `informativePrices` INITIAL 1 500 €. | Barrer uniquement `previousPrice` ; ne jamais présenter 1 500 € comme prix barré. |
| 7 | Promotion jusqu’au 5 décembre 2026 23 h UTC ; données figées au 16 novembre. | Masquer la promotion après `priceEnd` ; afficher la date de fraîcheur des données. |
| 8 | Chaussettes : 4 modèles. Deux sont en état `CORRUPTED` (noir 962376 à 3 €, fin de série ; blanc 8488911 à 3,79 €) ; deux couleurs ne sont vendues qu’en magasin (`CUBE_IN_STORE`). | Montrer en ligne les modèles `ACTIVE` ; les autres en « magasin seulement ». |
| 9 | 7 des 19 `structurationValues` du vélo valent « non concerné » (batterie, moteur…). | Les filtrer. |
| 10 | `availableInStores` donne des codes magasin (`"00081"`) sans nom ni adresse. | Référentiel de magasins à ajouter (au minimum ceux proches des spots d’Écume). |
| 11 | `reviews` ne contient qu’une note et un nombre : **aucun texte d’avis**. | Le tri intelligent des avis (niveau 4) demande un corpus : voir l’étude, §8. |
| 12 | Images sans texte alternatif ; aucune image de mise en situation (`context` vide). | Textes alternatifs à produire ; mise en situation créée par Écume. |
| 13 | `careSymbols` et `productBenefitPicto` donnent des identifiants de pictogrammes sans URL. | Icônes et libellés propres à Écume. |
| 14 | Le vélo est indexé « HOMME » seulement, avec un XS dès 154 cm. | Ne pas genrer l’affichage : la taille compte, pas le genre. |
| 15 | `guarantee` mélange un nombre d’années et du texte libre. | Extraire années et exceptions (cadre, fourche, peinture). |
| 16 | 37 et 54 chemins de catégories par produit. | Garder le chemin principal (`mainParentCategory`). |

## 4. Données à ajouter

| Ajout | Pourquoi | Source |
| --- | --- | --- |
| 2 à 3 produits de surf Olaian (combinaison 4/3, chaussons néoprène, top anti-UV) au même format | Troisième archétype « Conditions », branché sur la température de l’eau d’Écume | Fiches decathlon.fr, URL notée dans chaque fichier |
| Table « température de l’eau → épaisseur » | Recommandation de combinaison | Guide Decathlon « Comment choisir une combinaison de surf » |
| Référentiel de quelques magasins (code, nom, ville, atelier) | Disponibilité atelier et retrait | Pages magasins Decathlon |
| Corpus d’avis de démonstration, marqué `demo: true` | Tri des avis par l’IA | Rédigé par l’équipe et signalé comme tel |
| Glossaire (flare, tubeless, centerlock, axe traversant, bouclette…) | Mode débutant et accessibilité | Rédigé puis relu |

Tout ajout porte sa source ou la mention `demo: true`, comme les données synthétiques déjà présentes dans Écume.
