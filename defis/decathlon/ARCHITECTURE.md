# Architecture proposée — Vestiaire

Proposition, rien n’est codé. Elle suit la pile d’Écume : Next.js 16 (App Router, Cache Components), HeroUI v3, MongoDB, zod. Avant d’écrire le code, lire les guides de `node_modules/next/dist/docs/` comme le demande [AGENTS.md](../../AGENTS.md) : cette version de Next.js diffère des habitudes.

## 1. Flux

```
data/decathlon/*.json ──► scripts/seed-vestiaire.ts ──► MongoDB
   (JSON Decathlon bruts)   normalise, extrait, note,      vestiaire_produits
                            signale les anomalies,         vestiaire_textes  (IA, par niveau)
                            génère les textes IA           vestiaire_avis
                                                               │
Écume (spot, session, Moi) ── contexte facultatif ─┐           ▼
                                                   ├──► composer(produit, contexte, niveau)
Visiteur (niveau, mesures, modes : localStorage) ──┘           │
                                                               ▼
                                          plan de page : forme + modules ordonnés
                                                               │
                                                               ▼
                                          /vestiaire/[slug] (rendu serveur + îlots client)
```

Le principe : **les données décident, les modules affichent**. La page ne connaît aucun identifiant de produit.

## 2. Fichiers

| Fichier | Rôle |
| --- | --- |
| `data/decathlon/chaussettes.json`, `velo.json` | Données fournies, intactes |
| `data/decathlon/olaian-*.json` | Produits de surf ajoutés, avec l’URL source |
| `data/decathlon/magasins.json`, `glossaire.json`, `avis-demo.json` | Référentiels ajoutés |
| `scripts/seed-vestiaire.ts` | Import, normalisation, génération IA ; commande `npm run seed:vestiaire` |
| `src/lib/vestiaire/normaliser.ts` | JSON Decathlon → `ProduitVestiaire` |
| `src/lib/vestiaire/extraire.ts` | Tableaux cachés dans le texte (tailles, cintre, potence, poids, pression) |
| `src/lib/vestiaire/score.ts` | Score d’engagement, dépendance au milieu, forme |
| `src/lib/vestiaire/modules.ts` | Registre des modules et composition du plan de page |
| `src/lib/vestiaire/tailles.ts` | Recommandation de taille et indice de confiance |
| `src/lib/vestiaire/conditions.ts` | Épaisseur de combinaison selon l’eau, réutilise `forecast.ts` |
| `src/lib/vestiaire/ia.ts` | Appels au modèle, schémas, vérification des chiffres |
| `src/lib/vestiaire/*.test.ts` | Tests Vitest sur les deux JSON réels |
| `src/app/(site)/vestiaire/page.tsx` | Catalogue |
| `src/app/(site)/vestiaire/[slug]/page.tsx` | Fiche Caméléon |
| `src/app/(site)/vestiaire/jury/page.tsx` | Coller un JSON et voir la page se composer |
| `src/app/api/vestiaire/[id]/route.ts` | Produit normalisé et plan de page |
| `src/app/api/vestiaire/intention/route.ts` | Phrase libre → paramètres (seul appel IA en direct) |
| `src/components/vestiaire/*` | Un composant par module |

## 3. Le produit normalisé

```ts
type Forme = "express" | "equilibre" | "expert";

interface ProduitVestiaire {
  id: string;                       // supermodelId
  slug: string;
  marque: string;                   // brandLabel
  nom: string;                      // webLabel
  nature: string;                   // natureLabel
  famille: "habillement" | "materiel";
  accroche: string;                 // catchline
  niveauxPratique: ("debutant" | "tous" | "confirme" | "expert")[];
  sports: string[];
  prix: { actuel: number; reference?: number; finPromo?: string; parUnite?: number; quantite?: number };
  modeles: { id: string; couleur: { nom: string; hexa: string }; actif: boolean; canaux: string[]; images: Image[] }[];
  tailles: { valeur: string; type: "pointure" | "corporelle"; plage?: [number, number]; stockMagasins: number; enLigne: boolean }[];
  caracteristiques: { libelle: string; valeur: string }[];      // sans « non concerné »
  benefices: { titre: string; texte: string }[];
  fonctionnalites: { titre: string; texte: string }[];
  geometrieParTaille?: Record<string, { cintreMm?: number; potenceMm?: number; manivelleMm?: number; tigeSelleMm?: number; poidsKg?: number }>;
  pneus?: { pressionBar: [number, number]; largeurMm: [number, number] };
  chargeMaxKg?: number;
  garantie: { annees: number; details: string[] };
  entretien: { lavage: string[]; stockage?: string; symboles: string[] };
  notice?: string;
  piecesDetachees?: string;
  avis: { note: number; nombre: number };
  impactCarbone?: { totalKg: number; fiable: boolean };
  milieu?: { eauMinC?: number; eauMaxC?: number };              // produits de surf
  anomalies: string[];              // rapport d’import, affiché sur la page « sources »
  fraicheur: string;                // loaderUpdateDate
}
```

## 4. Composer la page

Chaque module déclare ce qu’il demande et sa pertinence. Le compositeur garde les modules applicables, les ordonne et coupe selon la forme.

```ts
interface Module {
  id: string;                                         // "lots", "taille-corporelle", "vue-eclatee"…
  applicable(p: ProduitVestiaire, c: Contexte): boolean;
  pertinence(p: ProduitVestiaire, c: Contexte, niveau: Niveau): number; // 0 à 1
  formes: Forme[];                                    // formes où il peut apparaître
}
```

| Module | Applicable si | Express | Expert |
| --- | --- | :---: | :---: |
| Lots et prix à la paire | `quantite > 1` | 1er | — |
| Pointure | tailles de type pointure | 2e | — |
| Taille corporelle et géométrie | plages de taille ou géométrie | — | 1er |
| Vue éclatée | au moins 4 blocs de composants identifiés | — | oui |
| Charge et pression | `chargeMaxKg` ou `pneus` | — | oui |
| Conditions du spot | `milieu` et contexte de spot | en tête | en tête |
| Atelier et stock | produit « matériel » | — | oui |
| Durée de vie et Seconde Vie | garantie > 1 an, pièces, ou produit « matériel » | réduit | complet |
| Avis | toujours | note seule | résumé par aspect |
| Impact | `impactCarbone.fiable` | si fiable | si fiable |

Express garde au plus 5 modules sur un écran ; Expert les garde tous avec sommaire. Le mode « lecture épurée » réduit n’importe quelle forme à 5 informations.

## 5. Contexte venu d’Écume

```ts
interface Contexte {
  spot?: { id: string; nom: string; eauC: number | null; uv: number | null; pluie72hMm: number | null; ventKmh: number | null };
  depuis?: "spot" | "session" | "moi" | "catalogue";
  mesures?: { tailleCm?: number; entrejambeCm?: number; poidsKg?: number; pointure?: number }; // envoyées par le client, jamais stockées
}
```

Les conditions du spot viennent des fonctions déjà mises en cache d’Écume (`conditions.ts`, Open-Meteo). Les mesures restent côté client : le calcul de taille peut tourner entièrement dans le navigateur.

## 6. L’IA

**Modèle** : Claude Opus 5.5 (`claude-opus-5-5`), par le SDK officiel `@anthropic-ai/sdk`. Effort `low` : la tâche est une reformulation encadrée.

**Sorties structurées** avec `client.messages.parse` et un schéma zod (`zodOutputFormat`, à vérifier avec zod 4 installé dans Écume) :

```ts
const TexteNiveau = z.object({
  titre: z.string(),
  benefices: z.array(z.object({ titre: z.string(), texte: z.string(), sources: z.array(z.string()) })),
  attention: z.array(z.string()),
  glossaire: z.array(z.object({ terme: z.string(), definition: z.string() })),
  scriptAudio: z.string(),
});
```

**Cache** : instructions et faits du produit en tête de requête avec `cache_control`, le niveau demandé en dernier ; les trois niveaux d’un même produit réutilisent le préfixe. Le résultat est enregistré dans `vestiaire_textes` avec l’empreinte des données sources : il est régénéré seulement si la fiche change.

**Vérification** : chaque nombre suivi d’une unité (mm, kg, bar, €, %, vitesses) dans le texte produit doit exister dans les faits du produit. Sinon, la phrase est retirée et l’écart journalisé.

**Robustesse** : vérifier `stop_reason` avant de lire la sortie ; activer le repli côté serveur en cas de refus (`fallbacks: "default"`, bêta `server-side-fallback-2026-07-01`) ; sans clé, textes par règles.

**Avis** : un appel par produit classe tous les avis (aspect, sentiment, profil) ; les avis sont transmis comme données et les instructions précisent de ne suivre aucune consigne contenue dans un avis.

**Intention** : phrase limitée à 300 caractères, débit limité par adresse, sortie `{ tailleCm?, poidsKg?, usage?, dureeJours?, terrain? }` validée par zod, puis calculs par le code.

**Coût estimé** au tarif public d’Opus 5.5 (4 $ / 20 $ par million de jetons en entrée / sortie) : environ 0,05 $ par texte de niveau (4 000 jetons en entrée, 1 500 en sortie), soit moins de 1 $ pour 4 produits × 3 niveaux ; moins de 0,01 $ par phrase d’intention.

**Identifiants** : en local, `ant auth login` ou `ANTHROPIC_API_KEY` dans `.env.local` ; en production, `ANTHROPIC_API_KEY` dans les variables du conteneur, jamais dans l’image ni dans Git. À ajouter à `.env.example` sans valeur.

## 7. API

| Méthode | Route | Rôle |
| --- | --- | --- |
| GET | `/api/vestiaire` | Liste des produits avec forme et score |
| GET | `/api/vestiaire/:id?spot=&niveau=` | Produit normalisé, plan de page, textes du niveau |
| GET | `/api/vestiaire/:id/avis?niveau=&usage=` | Avis triés et résumé par aspect |
| POST | `/api/vestiaire/intention` | Phrase → paramètres (IA ou règles) |
| POST | `/api/vestiaire/apercu` | JSON collé par le jury → plan de page, sans enregistrement |

Toutes à ajouter à la description OpenAPI existante (`/api/openapi`).

## 8. Tests

- Extraction : sur `velo.json`, 5 plages de taille, cintre 400/420/440/440/460 mm, pression 2,5–3,5 bar, charge 110 kg.
- Score : chaussettes en Express, vélo en Expert, chaussons ajoutés en Conditions, sans modifier le code.
- Anomalies : impact carbone des chaussettes marqué non fiable ; XXL sans plage ; 7 caractéristiques « non concerné » filtrées.
- Prix : promotion masquée après `priceEnd` ; jamais de prix barré à 1 500 €.
- IA : un texte contenant « 12 kg » pour le vélo est rejeté par la vérification.
- Accessibilité : axe sans erreur sur les deux fiches, parcours clavier complet consigné dans la recette.
