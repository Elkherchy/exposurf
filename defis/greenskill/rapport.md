# GreenSkill : passage du skill sur ExpoSurf

Le skill `greenskill-analyser` a été passé sur le code d’ExpoSurf pendant la Nuit. Ce rapport donne ce qu’il a trouvé, ce qui a été corrigé, ce qui a été gardé et pourquoi, et les mesures avant / après.

## Le skill

- Dossier : [`.claude/skills/greenskill-analyser/`](../../.claude/skills/greenskill-analyser/SKILL.md), au format des skills Claude.
- `SKILL.md` décrit la démarche : scanner, trier les vrais problèmes des faux positifs, corriger, mesurer, écrire le rapport.
- `scripts/scan.mjs` est le scanner, sans dépendance : `node .claude/skills/greenskill-analyser/scripts/scan.mjs src` (ajouter `--json` pour un rapport).
- Il cherche dix structures coûteuses : requêtes MongoDB ou appels réseau dans une boucle, API externe sans cache, collection lue en entier, recherche linéaire dans une boucle, minuterie fréquente, copie profonde, polices préchargées en trop, images lourdes, `<img>` non redimensionnées. Le tableau complet est dans `SKILL.md`.

Dans Claude Code, on le déclenche par `/greenskill-analyser` ou en demandant d’alléger le code.

## Méthode de mesure

- Deux commits comparés : `c8a73fe` (avant le passage) et le commit qui ajoute ce rapport (après). Chacun est compilé en production (`next build && next start`) dans sa propre copie (`git worktree`), pour ne mesurer que les corrections.
- Navigateur : Chrome sans interface, écran mobile 390 × 844, cache vidé avant chaque page, trois passages. Les octets transférés sont identiques d’un passage à l’autre.
- Le LCP mesuré en local a varié de 84 à 6 676 ms pour une même page : il n’est pas retenu comme preuve.
- Calcul serveur : données synthétiques de taille croissante, résultats des deux versions vérifiés identiques, médiane de 15 passages.

## Résultats

### Octets téléchargés au premier chargement d’une page

| Page | Avant | Après | Gain |
| --- | ---: | ---: | ---: |
| Accueil | 937 Ko | 542 Ko | −395 Ko (−42 %) |
| Fiche d’un spot (Anglet, La Barre) | 956 Ko | 562 Ko | −394 Ko (−41 %) |
| Lancer une session | 947 Ko | 553 Ko | −394 Ko (−42 %) |

D’où vient le gain, sur chaque page :

| Poste | Avant | Après |
| --- | ---: | ---: |
| Polices | 186 Ko | 43 Ko |
| Image de fond | 376 Ko | 125 Ko |
| JavaScript | 272 à 288 Ko | inchangé |

Pour 1 000 premières visites, cela fait environ 390 Mo de moins à transférer.

### Calcul des statistiques par spot (tableau de bord Surfrider)

| Volume | Avant | Après | Facteur |
| --- | ---: | ---: | ---: |
| Aujourd’hui : 13 spots, 600 sessions | 0,08 ms | 0,02 ms | ×3,7 |
| Une saison nationale : 150 spots, 20 000 sessions | 25 ms | 0,6 ms | ×41 |
| Plusieurs années : 400 spots, 100 000 sessions | 129 ms | 2,3 ms | ×55 |

Avec les données actuelles le gain est négligeable. Il compte quand ExpoSurf grandit : l’ancien calcul croissait comme spots × sessions, le nouveau comme spots + sessions.

### Scanner

27 constats avant, 17 après. Les 17 restants sont triés plus bas : 2 gardés volontairement et 15 faux positifs.

## Corrections appliquées

1. **Polices** ([`src/app/layout.tsx`](../../src/app/layout.tsx)).
   - Le sous-ensemble `latin-ext` n’est plus préchargé : le français tient dans `latin` (é, è, ç, œ, guillemets compris).
   - La police Inter, qui ne sert qu’à l’Espace Surfrider, n’est plus préchargée sur les pages publiques.
   - Vérification faite : seuls trois caractères du site sortent de `latin` (→, ≈, ⌘), et `latin-ext` ne les contenait pas non plus. L’affichage ne change donc pas.
2. **Image de fond** ([`public/ocean-aerial.webp`](../../public/ocean-aerial.webp)).
   - Elle passe de 1 600 × 2 402 px à 1 280 × 1 922 px, recompressée en WebP qualité 62, sans changer le cadrage.
   - Elle est affichée atténuée et désaturée. Les captures avant / après de l’accueil (ordinateur et mobile) diffèrent en moyenne de 0,5 sur 255 par pixel, ce qui est invisible.
3. **Tableau de bord Surfrider** ([`src/lib/data.ts`](../../src/lib/data.ts), `getDashboard`).
   - Les sessions et les signalements sont indexés une fois par spot (`Map.groupBy`), au lieu d’être tous relus pour chaque spot.
   - Les mois sont indexés de la même manière.
4. **Carte** ([`src/app/(site)/carte/page.tsx`](../../src/app/(site)/carte/page.tsx)) : même correction pour le nombre de signalements par spot.
5. **Chronomètre de session** ([`src/app/(site)/session/SessionTracker.tsx`](../../src/app/(site)/session/SessionTracker.tsx)).
   - Plus de rendu quand l’onglet est caché ; l’heure affichée se recale dès qu’il redevient visible.
   - Les navigateurs ralentissent déjà les minuteries des onglets cachés. La pause supprime le rendu qui restait.
6. **Export CSV** ([`src/app/api/export/route.ts`](../../src/app/api/export/route.ts)) : seuls les quatre champs utiles des spots sont lus.

Le typage et les 18 tests restent verts après les corrections.

## Constats gardés

| Constat | Verdict | Raison |
| --- | --- | --- |
| `src/lib/outbox.ts:96`, appel réseau dans une boucle | Gardé | File des fiches remplies hors ligne : de 0 à 3 éléments en pratique. Chaque fiche a son propre sort (envoyée, à réessayer, abandonnée). Une API d’envoi par lot n’apporterait rien de mesurable. |
| `src/lib/data.ts:302`, collection lue en entier (`listSessions`) | Gardé, à reprendre | Référentiel de 13 spots, quelques Ko. À corriger si le nombre de spots grandit : projection sur `name` et `city`. |

## Faux positifs

Le scanner signale toute recherche dans une boucle. La question de tri est : **la liste parcourue peut-elle grandir ?** Ici, non.

| Constat | Ce qui est parcouru |
| --- | --- |
| `SessionForm.tsx:218`, `:240` | Liste fixe des zones d’affluence, test dans un `Set` |
| `api/export/route.ts:52`, `:84`, `data.ts:134` | Les suivis santé d’une seule session (quelques réponses au plus) |
| `SpotDashboard.tsx:13`, `:46`, `SpotList.tsx:12`, `:26` | Les spots d’une région, sur 13 spots (à indexer par région au-delà de quelques centaines) |
| `data.ts:235`, `:241` | Les sessions d’un seul spot, déjà indexées : le total reste linéaire |
| `data.ts:252`, `:258`, `:264` | Listes fixes (symptômes, zones d’affluence, activités : 6 au plus) × sessions : linéaire |
| `progress.ts:56` | Les 9 objectifs d’un utilisateur |

## Limites du skill

- Le scanner lit le code ligne par ligne avec des expressions régulières, sans analyse syntaxique. Il signale large exprès, et le tri à la main fait partie de la démarche.
- Il ne voit pas les requêtes MongoDB sans index : à vérifier avec `explain()` sur la base réelle.
- Les images sont repérées par la taille des fichiers de `public/`. Une image appelée depuis le CSS n’est pas reliée à la page qui l’affiche.

## Refaire le passage

```bash
node .claude/skills/greenskill-analyser/scripts/scan.mjs src
```

Toute nouvelle police préchargée ou image ajoutée annule une partie du gain : relancer le scanner avant chaque mise en ligne.
