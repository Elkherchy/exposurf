# Écume — Nuit de l’Info 2026

Sujet 2020 (Surfrider Foundation) : **suivre l’activité des surfeurs et leur exposition au milieu**.
Avant la session, Écume dit si l’eau est sûre. Après, la fiche de session (moins de 30 s) part à Surfrider, qui peut tout visualiser et exporter.

Audit, TdR et cahier des charges : [document partagé](https://claude.ai/artifact/3hnxFPqRY6Lx6L61jPfcYC).

## Avant et pendant la Nuit

Le sujet 2020 était public : la base de l’application a été préparée du 1er au 3 décembre, avant le coup d’envoi de 16h39 (commit « Base ExpoSurf préparée avant le coup d’envoi »). Tout ce qui suit ce commit a été fait pendant la Nuit de l’Info, du 3 décembre 16h39 au 4 décembre 8h01 : `git log` en garde l’heure exacte.

| Pendant la Nuit | Où |
| --- | --- |
| Mise en ligne (Docker / Coolify + MongoDB Atlas) | [Guide de déploiement](docs/coolify.md) |
| Défis partenaires | dossier [`defis/`](defis/) |
| Vestiaire · défi Decathlon intégré au sujet principal | [Ouvrir dans Écume](https://ecume.siraj-ai.com/vestiaire) · [Documentation d’intégration](defis/decathlon/INTEGRATION.md) |

## Lancer le projet

Prérequis : Node 22+, MongoDB 7 en local (`brew services start mongodb-community@7.0`) ou une URI Atlas.

```bash
git clone https://github.com/Elkherchy/exposurf.git && cd exposurf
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
Sans ces variables, la page de connexion propose de créer le premier administrateur ; une clé opérateur `AUTH_SETUP_SECRET` est requise en production.

## Stack

- **Next.js 16** (App Router, Cache Components) créé avec `npx create-next-app`, TypeScript strict.
- **HeroUI v3** installé avec `npx heroui-cli install` (Button, TagGroup, Switch, TextField, Alert, Toast).
- **MongoDB** (pilote officiel) + **zod** pour la validation côté serveur.
- **Design** : polices Host Grotesk, Geist Mono, IBM Plex Sans Arabic ; cartes à liseré fin ; panneaux « stage » bleu nuit ; mots du titre qui montent, fondu vers le haut, barre qui descend ; thème clair, sombre ou système. Responsive : onglets en bas sur mobile, barre en haut et colonnes sur ordinateur.
- **Données ouvertes** : Open-Meteo (houle, eau, marée indicative, vent, pluie 72 h, UV), data.gouv.fr « Qualité des sites de baignade », OpenStreetMap via Leaflet.

## Choix techniques

| Choix | Pourquoi |
| --- | --- |
| **Next.js 16, App Router et Cache Components** | Pages composées côté serveur, prérendu partiel et API dans la même application. Les appels Open-Meteo sont mis en cache une heure (`"use cache"`) : la page d’un spot reste rapide sans interroger le service à chaque visite. |
| **MongoDB et zod** | Sessions, fiches et signalements sont des documents de forme variable : MongoDB les stocke tels quels. zod valide chaque entrée côté serveur, et les index TTL expirent les sessions sans tâche de ménage. |
| **Surfeur pseudonyme** (un identifiant aléatoire dans un cookie httpOnly) | Pas d’e-mail, pas de nom, pas de trace GPS : seul le spot est enregistré. Le consentement santé est séparé, la suppression se fait en un geste. Les données utiles à Surfrider existent sans identifier personne. |
| **Moteur de risque en fonction pure** (`src/lib/risk.ts`) | La règle (pluie sur 72 h, classement officiel, signalements récents) est lisible, documentée plus bas comme hypothèse à valider avec Surfrider, et couverte par des tests Vitest. |
| **File d’envoi hors ligne** (`src/lib/outbox.ts`) | Sur la plage, le réseau est faible : la fiche de session est gardée dans le navigateur puis envoyée. L’enregistrement est idempotent sur `clientId`, donc un renvoi ne crée pas de doublon. |
| **Données ouvertes sans clé** | Open-Meteo, data.gouv.fr « Qualité des sites de baignade » et OpenStreetMap : gratuits, sans compte, réutilisables par Surfrider. |
| **Comptes du personnel séparés et sécurisés** | Mots de passe hachés avec scrypt, sessions en base dont seule l’empreinte est stockée, verrouillage après échecs, passkeys (SimpleWebAuthn) et cycle de vie complet des accès ([défi FläktGroup](defis/flaktgroup/)). |
| **HeroUI v3 (React Aria)** | Composants accessibles de base (clavier, rôles ARIA, focus) pour les formulaires et le tableau de bord. |
| **Docker et MongoDB Atlas** | Une image reproductible, déployable sur n’importe quel hébergeur ([guide](docs/coolify.md)), et une base MongoDB gérée (Atlas). |

## Arborescence

```
src/
  app/
    page.tsx               Accueil : spot mis en avant + liste des spots
    spots/[id]/            Détail : pourquoi ce niveau, conditions, signaler
    session/               Chronomètre (stockage local, géolocalisation)
    session/fiche/         Fiche après session, file hors ligne
    moi/                   Stats, suivi santé à 24 h / 48 h, gardiens, suppression du compte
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
| POST | `/api/sessions/:id/symptoms` | Suivi santé J+1 ou J+2 (anciens J+3 conservés) |
| POST | `/api/reports` | Signalement de pollution |
| POST | `/api/surfrider/login` | Connexion (e-mail + mot de passe vérifiés en base), JSON ou formulaire |
| POST | `/api/surfrider/logout` | Déconnexion : session supprimée en base |
| POST | `/api/surfrider/setup` | Premier administrateur, seulement si aucun compte n’existe |
| GET | `/api/surfrider/me` | Compte connecté |
| POST | `/api/surfrider/mot-de-passe` | Changer son mot de passe (ferme les autres sessions) |
| GET · POST | `/api/surfrider/equipe` | Lister / demander l’arrivée de membres (administrateurs) |
| DELETE | `/api/surfrider/equipe/:id` | Ancienne suppression immédiate désactivée (410) ; utiliser Équipage |
| GET · POST | `/api/surfrider/demo` | Lire / basculer l’affichage des données de démo (cookie, toutes les pages) |
| GET | `/api/surfrider/sessions?q=&spot=&saison=off\|in&symptoms=1&limit=` | Sessions anonymisées filtrées (clé requise) |
| GET | `/api/surfrider/signalements?limit=` | Signalements de pollution (clé requise) |
| GET | `/api/stats` | Agrégats Surfrider (clé requise) |
| GET | `/api/export?format=csv\|json\|pdf&from=&to=&q=&spot=&season=&symptoms=1&demo=0` | Export anonymisé / rapport de plaidoyer (compte Surfrider requis) |

## Règle de risque (hypothèses à valider avec Surfrider)

Pluie sur 72 h ≥ 10 mm : +40 ; de 2 à 10 mm : +20. Classement officiel insuffisant / suffisant / bon : +30 / +15 / +5. Signalement de pollution dans les 48 h : +10 chacun (30 au plus).
Drapeau vert sous 30, jaune de 30 à 59, violet à partir de 60. Exposition = durée (h) × (1 + risque / 100).

## Accès à l’Espace Surfrider

- Comptes en base (`staff`) : mot de passe haché avec scrypt et sel aléatoire, 15 caractères minimum pour les nouveaux choix ; rôle administrateur ou analyste.
- Sessions en base (`staff_sessions`) : jeton aléatoire de 32 octets dans un cookie httpOnly `SameSite=Strict`, seule son empreinte SHA-256 est stockée ; expiration 12 h et après 30 min sans requête authentifiée ; contrôle explicite avant nettoyage TTL.
- 5 échecs de connexion verrouillent le compte 15 minutes ; même message pour un e-mail inconnu et un mauvais mot de passe.
- `src/proxy.ts` refuse toute page `/surfrider` ou API Surfrider sans cookie ; la session est ensuite vérifiée en base par la mise en page, chaque page et chaque route d’API.

## Données personnelles

Pseudonyme, sans e-mail ni nom. Consentement séparé pour la santé. Pas de trace GPS, seulement le spot. Export sans identifiant de surfeur. Suppression en un geste. Un déploiement réel exigerait un hébergeur certifié HDS pour les données de santé.
Les sessions `demo: true` sont synthétiques : elles illustrent le tableau de bord et ne doivent pas servir à l’analyse.

## Parcours « Ride for the Ocean »

- Départ : spot et horaires sauvegardés sur l’appareil, capture des prévisions en arrière-plan, géolocalisation ponctuelle facultative pour choisir le spot.
- Retour : trois cartes tactiles (fréquentation, produits et tasse, observations), navigation par boutons ou glissement sur l’en-tête. Brouillon local, reprise ultérieure, mode mains mouillées et fiche complète conservée pour la saisie manuelle.
- Dictée : Web Speech si le navigateur le permet, avec phrase saisissable en repli. Les suggestions restent à vérifier ; une ville correspondant à plusieurs spots n’en sélectionne aucun automatiquement.
- Montre : **simulation explicite**, sans connexion Garmin / Apple Watch ni détection GPS réelle. Les sessions simulées sont marquées `demo: true`, exclues du classement et du suivi santé.
- Rappels : **Web Push même application fermée**, à 15 minutes pour la fiche, puis 24 h et 48 h pour la santé avec consentement. Abonnements, échéances et reçus persistés dans Atlas ; worker Docker indépendant toutes les minutes, sans cron externe. Les anciennes réponses J+3 restent lisibles et exportables.
- Communauté : classement anonyme par spot, 10 points par journée avec session et 5 par journée avec signalement. Aucune récompense liée à un symptôme. Bannière après trois contributeurs connectés distincts en 12 h, sur signalements ou fiches de session ; données de démo exclues.
- Éco-gestes : barème ludique déclaré et expliqué dans la fiche ; ce n’est pas une mesure de pureté ou de toxicité. La crème solaire ne fait pas perdre de points.
- Surfrider : carte thermique mensuelle par spot, accent sur octobre–avril et comparaisons de symptômes à 24–48 h selon la pluie et la fréquentation des bateaux. Effectifs affichés, pluie inconnue exclue, aucune conclusion causale.
- Exports : CSV / JSON enrichis avec J+2 et provenance du suivi ; PDF de plaidoyer généré côté serveur, filtré et anonymisé, excluant par défaut la démo depuis le bouton dédié. Un PDF qui inclut des données de démo porte un avertissement.
- Action terrain : collecte Initiatives Océanes et bilan de Plastic Origins (programme terminé en 2025).

## Docker, Atlas et API dynamiques

[Configuration Coolify complète](docs/coolify.md). `docker-compose.yml` lance **web**, **push-worker** et **access-worker**, tous trois reliés à votre **MongoDB Atlas existant** par `MONGODB_URI`. Aucune base MongoDB n’est ajoutée à la production. Les clés VAPID sont générées avec `npm run push:setup`, conservées hors Git et fournies aux conteneurs au runtime. Les images ne contiennent aucun fichier `.env`.

Les écrans lisent les données MongoDB et Open-Meteo ; les vues se rafraîchissent à la minute lorsqu’elles sont visibles, ainsi qu’au retour du réseau. Les données synthétiques Surfrider sont masquées par défaut et restent consultables explicitement. Les erreurs réseau gardent la dernière valeur disponible et sont signalées ; aucun faux résultat ne remplace une réponse manquante.

| Route | Accès | Données / action |
| --- | --- | --- |
| `GET /api/openapi` | Public | Description OpenAPI 3.1 des API |
| `GET /api/health` | Public | Disponibilité web et connexion Atlas |
| `GET /api/catalogue` | Public | Référentiels des formulaires |
| `GET /api/spots` / `/api/conditions?spot=` | Public | Prévisions, webcams et alertes réelles |
| `GET /api/spots/:id/guardians` | Public | Classement anonyme calculé depuis les contributions |
| `GET /api/reports?spot=` | Public | Observations réelles, sans identité ni commentaire libre |
| `GET /api/me/overview` | Profil | Statistiques, sessions, objectifs et suivi santé dû |
| `GET / POST / DELETE /api/session-drafts` | Profil | Sortie de session et reprise depuis un push |
| `GET / POST / DELETE /api/push` | Profil | Configuration, abonnement de l’appareil et désabonnement |
| `GET /api/push/reminders` | Profil | Échéances des rappels sauvegardées dans Atlas |
| `POST /api/push/dispatch` | Secret serveur | Passage manuel de la file, facultatif avec le worker |
| `GET /api/stats?months=6\|12` | Surfrider | Statistiques et analyses réelles, selon les filtres de démonstration |

Un clic sur le push rouvre la session concernée. Une fiche complète annule son rappel à 15 minutes ; une réponse santé annule son échéance. Le retrait du consentement annule les suivis santé. La suppression du compte retire également les appareils et la file. Une sortie hors ligne doit être synchronisée avant de pouvoir être rappelée côté serveur. La livraison finale reste soumise à la connexion et aux réglages système du navigateur.


### Équipage — défi FläktGroup

Le parcours d’accès du personnel est décrit dans [defis/flaktgroup](defis/flaktgroup/README.md). Demande sur `/rejoindre`, suivi personnel, validation distincte et pause, invitation sur `/activer`, accueil sur `/surfrider/bienvenue`, passkeys et sessions dans Mon compte. La page Équipe devient Équipage : dossiers, départs, rappels, rapports de purge et démonstration utilisant le même moteur dans une base isolée.

Configurer l’origine d’authentification, la clé opérateur, le canal d’invitation et l’ordonnanceur selon [.env.example](.env.example). Les 30/90 jours sont des paramètres de démonstration à valider pour un usage réel. Les courriers sans fournisseur sont indiqués comme simulés ; aucune conformité ni certification de sécurité n’est supposée acquise.
