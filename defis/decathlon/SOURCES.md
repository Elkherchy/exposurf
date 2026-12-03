# Sources

Consultées le **3 décembre 2026**. L’énoncé intégral a aussi été fourni par l’utilisateur. Les seuils propres à Vestiaire (score, formes, règles d’accessoires) sont des décisions de conception, pas des exigences du défi.

| Source | Ce qu’elle éclaire |
| --- | --- |
| [Fiche officielle du défi](https://www.nuitdelinfo.com/defis/01a1d3ab-7a58-7620-8e3b-b460b643ae18) | Énoncé, quatre niveaux, lots, hub IUT du Littoral Côte d’Opale ; aucun barème ni format de rendu publié |
| [Dépôt de données du défi](https://github.com/Weamix/nuit_info_2026_decathlon_smart_description) | `chaussettes.json` et `velo.json`, analysés dans [DONNEES.md](DONNEES.md) |
| [Decathlon — Garantie des vélos Van Rysel, B’Twin, Rockrider](https://support.decathlon.fr/garantie-velos-decathlon-van-rysel-btwin-rockrider) | Cadres hors carbone garantis à vie (facture d’origine, conditions d’entretien), cadres carbone 5 ans pour les achats depuis le 1er juillet 2026 |
| [Decathlon — Passeport Vélo](https://conseilsport.decathlon.fr/passeport-produit-velo) | QR code sur le cadre : entretien guidé, pièces compatibles, carnet d’entretien, identification antivol, revente |
| [Decathlon — Vendre mon vélo](https://www.decathlon.fr/reprise-velo_lp-17TL6E) | Reprise des vélos (hors carbone), politique fixée par chaque magasin |
| [Decathlon — Vélos reconditionnés](https://www.decathlon.fr/produits-reconditionnes/velos-reconditionnes) | Vélos de seconde vie |
| [Decathlon — Prestations atelier vélo](https://support.decathlon.fr/prestations-velo) | Rendez-vous en ligne dans une partie des magasins seulement |
| [Decathlon — Révision et entretien en magasin](https://www.decathlon.fr/entretien-reparation-sav/revision-velo-et-entretien-en-magasin) | Prestations de révision ; tarifs à vérifier en ligne avant affichage |
| [Decathlon — Comment choisir une combinaison de surf](https://www.decathlon.fr/c/htc/comment-choisir-une-combinaison-de-surf_6b503267-f7be-4d19-9f77-85791a3044d7) | Table température de l’eau → épaisseur (moins de 12 °C : 5/4 ou 6/5/4 avec cagoule ; 12–17 °C : 4/3 ou 5/4 ; 17–21 °C : 3/2 à 4/3 ; 21–25 °C : 2 mm ; plus de 25 °C : 1 mm ou lycra) |
| [Ministère de l’Économie — Coût environnemental des vêtements](https://www.economie.gouv.fr/particuliers/mes-droits-conso/bien-consommer/vetements-ce-quil-faut-savoir-sur-le-nouvel-eco-score-textile) | Affichage environnemental volontaire des textiles depuis le 1er octobre 2025 ; à ne pas confondre avec le champ kg CO2e de la fiche |
| [W3C — WCAG 2.2](https://www.w3.org/WAI/WCAG22/quickref/) | Objectif AA, focus non masqué, taille des cibles, messages de statut |
| [Anthropic — Sorties structurées](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) | Réponses conformes à un schéma JSON |
| [Anthropic — Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) | Réutilisation du préfixe commun aux trois niveaux |

## Sources locales

[conditions.ts](../../src/lib/conditions.ts) et [forecast.ts](../../src/lib/forecast.ts) pour la température de l’eau, l’indice UV, le vent et la pluie ; [VoiceLog.tsx](../../src/components/VoiceLog.tsx) pour la dictée ; [seed.ts](../../scripts/seed.ts) pour les spots.
