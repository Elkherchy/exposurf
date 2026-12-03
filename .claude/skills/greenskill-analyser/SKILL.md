---
name: greenskill-analyser
description: Réduit la consommation de ressources (CPU, mémoire, réseau, requêtes base de données, octets envoyés) d'un projet TypeScript / Next.js / MongoDB. À utiliser quand on demande de « réduire la consommation », « éco-concevoir », « alléger » ou « optimiser » ce code, ou via /greenskill-analyser. Repère les structures coûteuses avec un scanner, trie les vrais problèmes des faux positifs, corrige, puis mesure avant et après.
---

# GreenSkill : réduire ce que le code consomme

Objectif : moins de travail pour la même réponse. Chaque correction doit être mesurée ; une correction qui ne change rien de mesurable n'est pas gardée.

## 1. Scanner

Depuis la racine du projet :

```bash
node .claude/skills/greenskill-analyser/scripts/scan.mjs src          # lecture humaine
node .claude/skills/greenskill-analyser/scripts/scan.mjs src --json   # pour un rapport
```

Règles détectées (gravité FORT > MOYEN > FAIBLE) :

| Règle | Ce qui coûte | Correction type |
| --- | --- | --- |
| `requete-en-boucle` | une requête MongoDB par tour de boucle (N+1) | une requête avec `$in`, `bulkWrite`, ou `aggregate` + `$group` |
| `fetch-en-boucle` | un appel réseau par élément | regrouper, `Promise.all`, cache |
| `fetch-sans-cache` | la même API externe rappelée à chaque visite | `"use cache"` + `cacheLife`, ou `next: { revalidate }` |
| `lecture-sans-limite` | toute une collection chargée en mémoire | `.project()` + `.limit()`, ou agrégation côté base |
| `recherche-quadratique` | `.filter`/`.find` dans une boucle : n × m | index `Map` / `Set` construit une fois |
| `sondage-frequent` | `setInterval` sous 30 s, même onglet caché (plus signalé une fois la pause en place) | intervalle plus long, pause sur `visibilitychange` |
| `copie-profonde` | `JSON.parse(JSON.stringify())` | `structuredClone` ou pas de copie |
| `polices-multiples`, `police-sous-ensemble` | polices préchargées sur chaque page | une famille préchargée, `latin` seul pour le français, `preload: false` ailleurs |
| `image-lourde` | fichier de `public/` de plus de 200 Ko, envoyé tel quel | taille d'affichage réelle + recompression (`cwebp -q 62 -resize 1280 0`) |
| `img-sans-optimisation` | `<img>` sans redimensionnement | `next/image`, ou `srcset` + `loading="lazy"` |

## 2. Trier : vrai problème ou faux positif ?

Le scanner est volontairement large. Pour chaque constat, répondre à une question : **la taille des données peut-elle grandir ?**

- `filter` sur une liste fixe de 5 éléments (constantes du domaine) : faux positif, on laisse.
- `filter` sur toutes les sessions pour chaque spot : vrai problème, il grandit avec les utilisateurs.
- `setInterval` d'une seconde pour un chronomètre affiché : nécessaire tant qu'il est visible, mais doit s'arrêter quand l'onglet est caché.
- Envoi séquentiel d'une file hors ligne : voulu (ordre et idempotence), on laisse et on le note.

Noter chaque décision dans le rapport : constat, verdict (corrigé / gardé), raison.

## 3. Corriger

Motifs de correction, du plus rentable au moins rentable :

```ts
// N+1 → une requête
for (const id of ids) await col.findOne({ _id: id });          // avant
await col.find({ _id: { $in: ids } }).toArray();                // après

// n × m → index
spots.map((spot) => ({ spot, sessions: all.filter((s) => s.spotId === spot._id) }));   // avant
const bySpot = Map.groupBy(all, (s) => s.spotId);                                       // après
spots.map((spot) => ({ spot, sessions: bySpot.get(spot._id) ?? [] }));

// Minuterie qui tourne onglet caché → pause
const tick = () => !document.hidden && setNow(Date.now());
```

Polices `next/font` : `subsets: ["latin"]`, et `preload: false` pour une famille qui ne sert que sur quelques pages. Avant de retirer `latin-ext`, chercher dans le code et les données les caractères hors du sous-ensemble `latin` : ils s'affichent dans la police de repli.

Images : recompresser sans changer le cadrage, puis comparer des captures de la page avant / après (ordinateur et mobile) ; une différence visible annule la correction.

## 4. Mesurer avant et après

- Poids d'une page : build de production (`next build && next start`) de la version avant et de la version après, cache vidé, puis octets transférés dans Chrome (DevTools ou script Puppeteer). Les octets sont stables d'une mesure à l'autre ; le LCP mesuré en local varie trop pour servir de preuve.
- Comparer deux commits, pas le dossier de travail : `git worktree add` pour chacun, afin de ne mesurer que les corrections.
- Coût serveur : temps de la route et nombre de requêtes base de données pour la même page.
- Les tests et le typage doivent rester verts après chaque correction.

## 5. Rapport

Écrire `defis/greenskill/rapport.md` : tableau des constats (fichier:ligne, règle, verdict, raison), corrections appliquées avec le diff résumé, mesures avant / après.
