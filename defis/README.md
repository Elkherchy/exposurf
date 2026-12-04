# Défis partenaires — Nuit de l’Info 2026

Sept défis retenus, choisis parce qu’ils s’appuient sur ce qu’Écume fait déjà. Un sous-dossier par défi : ce qui est demandé, comment il est jugé, ce que l’équipe livre et où le trouver dans l’application.

| Défi | Partenaire | Dossier | État |
| --- | --- | --- | --- |
| [Conforme by design](https://www.nuitdelinfo.com/defis/01a2313a-b91a-7577-8e83-b811bdd552c9) | IUT de Bayonne et du Pays Basque | [`conforme-by-design/`](conforme-by-design/) | À faire |
| [Data Detective](https://www.nuitdelinfo.com/defis/01a22d88-5efb-7525-a26f-c1dae37cd544) | BGH Experts & Conseils | [`data-detective/`](data-detective/) | À faire |
| [IA qu’à demander](https://www.nuitdelinfo.com/defis/01a21d6c-59ac-7989-829e-9b1e89e6bf0b) | Cyberg | [`ia-qu-a-demander/`](ia-qu-a-demander/) | À faire |
| [GreenSkill](https://www.nuitdelinfo.com/defis/01a21f23-42c9-7c60-89c8-11ec0c8b6ee4) | Salvia Développement | [`greenskill/`](greenskill/) | À faire |
| [Faire revenir une mascotte d’antan](https://www.nuitdelinfo.com/defis/01a21535-bf5f-7f01-a633-6e0c4f96e38a) | CESI Arras | [`mascotte/`](mascotte/) | À faire |
| [Jour 1 → Dernier jour](https://www.nuitdelinfo.com/defis/01a22cb7-8fff-70d1-80b1-32f1b9d8f2d3) | FläktGroup (hub EPSI Lille) | [`flaktgroup/`](flaktgroup/) | Étude enrichie, parcours implémenté ; recette et configuration en cours |
| [Description Produit Caméléon](https://www.nuitdelinfo.com/defis/01a1d3ab-7a58-7620-8e3b-b460b643ae18) | Decathlon Digital (hub IUT du Littoral Côte d’Opale) | [`decathlon/`](decathlon/) | Vestiaire intégré à Écume sur `/vestiaire`, accès direct dans la navigation ; niveaux 1 à 3 |

## Défis accessibles depuis le sujet principal

Le menu « Défis » de l’en-tête, le menu mobile et le pied de page donnent accès aux expériences intégrées :

- [Casse-site dans Écume](https://ecume.siraj-ai.com/casse-site) — [application autonome](https://casse-site.vercel.app/).
- [Info ou Intox dans Écume](https://ecume.siraj-ai.com/info-ou-intox) — [application autonome](https://info-ou-intox.vercel.app/).
- [Vestiaire dans Écume](https://ecume.siraj-ai.com/vestiaire).

Les trois routes partagent la même webview responsive : titre centré, retour aux spots, recharge et ouverture autonome. Chaque origine est fixée dans le code. Le document externe est déchargé quand on quitte la route, y compris avec le cache Activity de Next.js, pour arrêter ses animations et son audio en arrière-plan. Les jeux autorisent l’audio et le plein écran. Les défis ne chargent aucun iframe sur l’accueil.
