# Vestiaire dans le sujet principal Écume

Le parcours « avant la session » relie les conditions du spot à la préparation de l’équipement. La page [Écume / Vestiaire](https://ecume.siraj-ai.com/vestiaire) donne accès au moteur Caméléon du défi Decathlon Digital, hébergé sur [vestiaire.siraj-ai.com](https://vestiaire.siraj-ai.com/).

## Accès et usage

« Vestiaire » est accessible dans la navigation centrale d’Écume sur ordinateur, le menu sur mobile et le pied de page. Dans la vue intégrée, l’en-tête d’Écume reste disponible sur ordinateur. Sur mobile, une seule barre compacte contient le retour aux spots, le titre centré et les commandes du cadre, pour réserver plus de place au contenu. « Les spots » ramène au sujet principal ; « Site complet » ouvre l’application autonome. Le bouton de recharge ne recharge que Vestiaire.

Le visiteur conserve les fiches produit Express et Expert, le comparateur, le mode jury et les réglages de lecture du site original. L’équipement reste un complément aux conditions du spot : aucun achat ni avis sanitaire n’est simulé par Écume.

## Choix techniques

- Route dédiée `src/app/vestiaire/page.tsx`, rendue avec le même en-tête qu’Écume.
- `src/components/VestiaireWebView.tsx` charge uniquement l’origine HTTPS fixe de Vestiaire, au moment où cette route est ouverte. Aucun iframe n’est chargé sur l’accueil ni sur les pages de spots.
- Une hauteur `100dvh`, avec repli `100svh`, répartit l’écran entre l’en-tête, la barre de retour et le cadre. Seul le contenu du cadre défile. Aucun verrou de défilement n’est ajouté au document global.
- Le pied de page et les onglets flottants ne recouvrent pas le cadre sur cette route. Le retour et le menu d’Écume restent accessibles, y compris sur mobile et en paysage.
- Pas de polling, de copie du catalogue, de proxy HTML ni de chargement anticipé de Vestiaire sur les autres pages. Le navigateur réutilise le cache des ressources du site autonome.
- Next.js conserve les dernières routes dans `Activity`. À la sortie de Vestiaire, le document externe est déchargé pour arrêter ses scripts et animations en arrière-plan. Une nouvelle ouverture recharge le catalogue en réutilisant le cache HTTP.
- Le cadre possède un titre accessible, un indicateur de chargement, une ouverture autonome toujours disponible et un accès direct proposé si le chargement dépasse 12 secondes.
- Le sandbox autorise les scripts, formulaires, préférences locales, téléchargements et liens ouverts dans un nouvel onglet. Il n’autorise pas la navigation du parent. Écume ne lit ni ne partage les cookies, mots de passe ou données du cadre.
- Vestiaire doit continuer à autoriser l’intégration depuis Écume. Si une politique `frame-ancestors` est ajoutée, inclure explicitement `https://ecume.siraj-ai.com`. L’accès autonome reste disponible.

## Recette

1. Depuis l’accueil d’Écume, ouvrir « Vestiaire » ; vérifier l’état actif dans la navigation.
2. Faire défiler le catalogue dans le cadre, ouvrir les chaussettes et le vélo, puis revenir par la navigation Vestiaire.
3. Vérifier le comparateur, le mode jury et les réglages de lecture.
4. Tester à 320, 390, 768, 1024 et 1440 px, ainsi qu’en paysage : aucune barre horizontale et aucune action masquée par les onglets mobiles.
5. Vérifier le retour aux spots, l’ouverture autonome et la recharge du cadre.
6. Au clavier, parcourir les commandes de la barre puis entrer et sortir du cadre. Vérifier les titres et noms accessibles.
7. Contrôler que l’accueil d’Écume ne charge aucune ressource de `vestiaire.siraj-ai.com`.

Les documents d’étude décrivent aussi des extensions prévues. Leur présence dans ces documents ne signifie pas qu’elles sont toutes livrées : l’état des niveaux reste indiqué dans [README.md](README.md).
