# ExpoSurf — Nuit de l’Info 2026

Sujet 2020 (Surfrider Foundation) : **suivre l’activité des surfeurs et leur exposition au milieu**.
Avant la session, ExpoSurf dit si l’eau est sûre. Après, la fiche de session (moins de 30 s) part à Surfrider, qui peut tout visualiser et exporter.

Audit, TdR et cahier des charges : [document partagé](https://claude.ai/artifact/3hnxFPqRY6Lx6L61jPfcYC).

## Avant et pendant la Nuit

Le sujet 2020 était public : la base de l’application a été préparée du 1er au 3 décembre, avant le coup d’envoi de 16h39 (commit « Base ExpoSurf préparée avant le coup d’envoi »). Tout ce qui suit ce commit a été fait pendant la Nuit de l’Info, du 3 décembre 16h39 au 4 décembre 8h01 : `git log` en garde l’heure exacte.

| Pendant la Nuit | Où |
| --- | --- |
| Mise en ligne (Vercel + MongoDB Atlas) | URL dans le rendu |
| Défis partenaires | dossier [`defis/`](defis/) |

## Lancer le projet

Prérequis : Node 22+, MongoDB 7 en local (`brew services start mongodb-community@7.0`) ou une URI Atlas.

```bash
npm install
cp .env.example .env.local   # MONGODB_URI, MONGODB_DB, comptes Surfrider de démo
npm run seed                 # 13 spots + classement officiel + données de démo + comptes Surfrider
npm run dev                  # http://localhost:3000
```

| Script | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement (Turbopack) |
| `npm run build` | Build de production (Cache Components, prérendu partiel) |
| `npm run seed` | Importe les spots depuis `data/qualite-sites-baignade.csv` et régénère les données `demo: true` |
| `npm test` | Tests du moteur de risque (Vitest) |
| `npm run typecheck` / `npm run lint` | TypeScript strict / ESLint |

Espace Surfrider : `/surfrider` (connexion sur `/surfrider/connexion`). Les comptes administrateur et analyste sont créés par le seed à partir des variables `SURFRIDER_*` de `.env.local` ; les identifiants de la version en ligne sont transmis au jury avec le rendu, pas dans ce dépôt.
Sans ces variables, la page de connexion propose de créer le premier administrateur.

## Stack

- **Next.js 16** (App Router, Cache Components) créé avec `npx create-next-app`, TypeScript strict.
- **HeroUI v3** installé avec `npx heroui-cli install` (Button, TagGroup, Switch, TextField, Alert, Toast).
- **MongoDB** (pilote officiel) + **zod** pour la validation côté serveur.
- **Design** : polices Host Grotesk, Geist Mono, IBM Plex Sans Arabic ; cartes à liseré fin ; panneaux « stage » bleu nuit ; mots du titre qui montent, fondu vers le haut, barre qui descend ; thème clair, sombre ou système. Responsive : onglets en bas sur mobile, barre en haut et colonnes sur ordinateur.
- **Données ouvertes** : Open-Meteo (houle, eau, marée indicative, vent, pluie 72 h, UV), data.gouv.fr « Qualité des sites de baignade », OpenStreetMap via Leaflet.

## Arborescence

```
src/
  app/
    page.tsx               Accueil : spot mis en avant + liste des spots
    spots/[id]/            Détail : pourquoi ce niveau, conditions, signaler
    session/               Chronomètre (stockage local, géolocalisation)
    session/fiche/         Fiche après session, file hors ligne
    moi/                   Stats, suivi santé J+1/J+3, suppression du compte
    carte/                 Carte Leaflet des spots et signalements
    signaler/              Signalement de pollution
    (site)/                Site public (navigation, pied de page)
    surfrider/             Espace Surfrider : tableau de bord, spots, sessions, santé,
                           fréquentation, signalements, exports
    api/                   Routes REST (voir ci-dessous)
  components/              AppNav, SpotHero, SpotList, Choices, Motion, ThemeToggle…
  lib/
    risk.ts (+ test)       Moteur de risque et exposition
    forecast.ts            Synthèse Open-Meteo (pur, testable)
    conditions.ts          Appels Open-Meteo mis en cache 1 h ("use cache")
    data.ts                Accès MongoDB, stats surfeur, agrégats Surfrider
    domain.ts              Référentiels de la fiche Surfrider + schémas zod
scripts/seed.ts            Import des spots et données de démo
```

## API

| Méthode | Route | Rôle |
| --- | --- | --- |
| GET | `/api/spots` | Spots, conditions et risque courant |
| GET | `/api/conditions?spot=` | Conditions détaillées et alertes UV / eau froide |
| POST | `/api/me` | Créer un profil pseudonyme (cookie httpOnly) |
| PATCH / DELETE | `/api/me` | Consentements / suppression du compte et des données |
| POST / GET | `/api/sessions` | Enregistrer une session (idempotent sur `clientId`) / historique |
| POST | `/api/sessions/:id/symptoms` | Suivi santé J+1 ou J+3 |
| POST | `/api/reports` | Signalement de pollution |
| POST | `/api/surfrider/login` | Connexion (e-mail + mot de passe vérifiés en base), JSON ou formulaire |
| POST | `/api/surfrider/logout` | Déconnexion : session supprimée en base |
| POST | `/api/surfrider/setup` | Premier administrateur, seulement si aucun compte n’existe |
| GET | `/api/surfrider/me` | Compte connecté |
| POST | `/api/surfrider/mot-de-passe` | Changer son mot de passe (ferme les autres sessions) |
| GET · POST | `/api/surfrider/equipe` | Lister / ajouter des membres (administrateurs) |
| DELETE | `/api/surfrider/equipe/:id` | Retirer un membre et fermer ses sessions (administrateurs) |
| GET · POST | `/api/surfrider/demo` | Lire / basculer l’affichage des données de démo (cookie, toutes les pages) |
| GET | `/api/surfrider/sessions?q=&spot=&saison=off\|in&symptoms=1&limit=` | Sessions anonymisées filtrées (clé requise) |
| GET | `/api/surfrider/signalements?limit=` | Signalements de pollution (clé requise) |
| GET | `/api/stats` | Agrégats Surfrider (clé requise) |
| GET | `/api/export?format=csv\|json&from=&to=&q=&spot=&season=&symptoms=1&demo=0` | Export anonymisé (clé requise) |

## Règle de risque (hypothèses à valider avec Surfrider)

Pluie sur 72 h ≥ 10 mm : +40 ; de 2 à 10 mm : +20. Classement officiel insuffisant / suffisant / bon : +30 / +15 / +5. Signalement de pollution dans les 48 h : +10 chacun (30 au plus).
Drapeau vert sous 30, jaune de 30 à 59, violet à partir de 60. Exposition = durée (h) × (1 + risque / 100).

## Accès à l’Espace Surfrider

- Comptes en base (`staff`) : mot de passe haché avec scrypt et sel aléatoire, 12 caractères minimum ; rôle administrateur ou analyste.
- Sessions en base (`staff_sessions`) : jeton aléatoire de 32 octets dans un cookie httpOnly `SameSite=Strict`, seule son empreinte SHA-256 est stockée ; expiration 12 h (index TTL).
- 5 échecs de connexion verrouillent le compte 15 minutes ; même message pour un e-mail inconnu et un mauvais mot de passe.
- `src/proxy.ts` refuse toute page `/surfrider` ou API Surfrider sans cookie ; la session est ensuite vérifiée en base par la mise en page, chaque page et chaque route d’API.

## Données personnelles

Pseudonyme, sans e-mail ni nom. Consentement séparé pour la santé. Pas de trace GPS, seulement le spot. Export sans identifiant de surfeur. Suppression en un geste. Un déploiement réel exigerait un hébergeur certifié HDS pour les données de santé.
Les sessions `demo: true` sont synthétiques : elles illustrent le tableau de bord et ne doivent pas servir à l’analyse.
