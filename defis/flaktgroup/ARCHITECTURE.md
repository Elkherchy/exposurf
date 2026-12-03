# Architecture du cycle de vie

État de conception au 3 décembre 2026. Les fichiers cités sont la source de vérité. L’architecture couvre le parcours opérationnel et une démonstration séparée.

## États et responsabilités

```mermaid
stateDiagram-v2
    [*] --> requested: demande
    requested --> reviewing: prise en charge par administration
    reviewing --> waiting: précision demandée
    waiting --> requested: réponse du membre
    waiting --> reviewing: reprise par administration
    reviewing --> paused: prérequis manquant
    waiting --> paused: prérequis manquant
    paused --> requested: reprise explicite
    reviewing --> rejected: refus motivé
    waiting --> rejected: refus motivé
    paused --> rejected: refus motivé
    reviewing --> invited: validation par autre acteur
    invited --> invited: renouvellement du secret
    invited --> active: activation à usage unique
    active --> closure_scheduled: départ planifié
    closure_scheduled --> active: annulation avant coupure
    closure_scheduled --> suspended: date de coupure
    active --> suspended: révocation urgente
    suspended --> closed: purge à échéance
    rejected --> closed: fin de conservation du dossier
    closed --> [*]
```

`closure_scheduled` est une projection de `status=active` avec un objet `departure` ; `closed` est la disparition du compte avec rapport de purge. Ne pas dupliquer ces projections dans un second champ qui pourrait diverger. Une demande non activée expire aussi selon `trackingExpiresAt`.

| Action | Garde essentielle | Effet |
| --- | --- | --- |
| Examiner | Administration authentifiée, version attendue | Responsable et état En cours |
| Attendre/refuser | Motif borné, transition autorisée | Historique et échéance |
| Pause | Motif et date future | Aucun accès accordé |
| Reprendre | État pause/attente | Retour à une instruction explicite |
| Valider | Demandeur différent, aucun rôle choisi par le client public | Invitation et récapitulatif |
| Activer | Secret valide, non consommé, non expiré | Mot de passe, état actif, prise en main |
| Planifier | Cible analyste active, repreneur valide | Dates de coupure et purge |
| Se connecter | État actif, avant départ, preuve de connexion valide | Nouvelle session serveur |
| Purger | Échéance atteinte, verrou de traitement | Nettoyage borné et rapport |

La machine pure vit dans [lifecycle-policy.ts](../../src/lib/lifecycle-policy.ts). Les autorisations doivent rester côté serveur, même quand l’interface masque une action.

## Modèle de données

Le document `staff` regroupe l’identité, le statut, la version du dossier et les empreintes temporaires. Cette agrégation permet une décision ou une activation en une écriture atomique.

| Groupe | Champs principaux | Règle |
| --- | --- | --- |
| Identité | nom, mail normalisé, rôle, antenne | Mail unique ; rôle analyste pour une demande publique |
| Accès | `status`, `authVersion` | Un ancien document sans statut reste actif pour migration |
| Dossier | `lifecycleVersion`, `requestedBy`, `ownerId`, `dueAt`, `events` | Compare-and-set ; historique borné à 60 événements |
| Responsable | `managerId` | Relation de suivi, sans nouveau pouvoir global |
| Suivi | `trackingDigest`, `trackingExpiresAt` | Secret de consultation uniquement |
| Invitation | empreinte, expiration | Consommée lors de l’écriture d’activation |
| Récupération | empreinte, expiration | 30 min ; remplacement invalide le précédent |
| Prise en main | liste de tâches | Pas de journal de surveillance de navigation |
| Départ | coupure, purge, politique, motif, repreneur | La conservation n’autorise pas la connexion |

Autres collections : `staff_sessions`, `staff_passkeys`, `auth_challenges`, `auth_rate_limits`, `auth_notices`, `staff_purge_receipts`, `auth_system`. Le rapport de purge décrit la base opérationnelle ; il ne promet pas d’effacement instantané des sauvegardes ou des prestataires.

## Connexion et secrets

- Passkeys via SimpleWebAuthn : origine et RP ID attendus, vérification utilisateur obligatoire, défi 5 min consommé atomiquement et lié au navigateur. L’enregistrement est aussi lié à la session confirmée par mot de passe.
- Seules la clé publique et les métadonnées nécessaires sont conservées. La vérification biométrique reste du côté de l’authentificateur.
- Nouveaux mots de passe : minimum 15, maximum 128 caractères, normalisation NFC ; scrypt N=65536, r=8, p=2, sel aléatoire, comparaison à temps constant. Préfixe `scrypt-v2$` ; vérification du format historique NFKC conservée. Deux calculs simultanés au maximum par processus.
- Sessions : secret de 32 octets, empreinte SHA-256 en base, cookie HttpOnly/SameSite Strict/Secure en production, 12 h absolues et 30 min d’inactivité. La version attendue évite de créer une session après une révocation concurrente.
- Invitations : secret de 32 octets, empreinte seule, 72 h, renouvellement invalidant l’ancien secret. L’URL utilise un fragment retiré après lecture ; les API reçoivent les secrets hors de leur chemin.
- Réponses d’erreur neutres et compteurs partagés par action/adresse. Les budgets globaux protègent le coût du hachage mais ne remplacent pas une protection réseau en amont.
- Les mutations du périmètre auth exigent l’origine exacte configurée et refusent `cross-site`. Les nouveaux formulaires JSON sont bornés à 64 Kio. Les réponses sensibles sont `no-store`.

La possibilité de se connecter par mot de passe et de récupérer par e-mail demeure une voie plus exposée au phishing qu’une passkey. Une politique passkey obligatoire demande une stratégie de récupération cohérente ; ce n’est pas une option à cocher sans étude.

## Routes

| Route | Accès | But |
| --- | --- | --- |
| `POST /api/acces/request` | Public limité | Demande |
| `POST /api/acces/track` | Secret de suivi | Projection minimale |
| `POST /api/acces/reply` | Secret, dossier en attente | Réponse |
| `POST /api/acces/activate` | Secret d’invitation | Activation |
| `POST /api/acces/recover`, `/reset` | Public limité / secret | Récupération |
| `GET /api/acces/gestion` | Administration | Dossiers et courriers |
| `POST /api/acces/gestion` | Administration + mot de passe | Décision, départ, coupure, traitement manuel |
| `POST /api/surfrider/passkeys/{action}` | Selon action, session pour inscription | Défis et vérification WebAuthn |
| `GET/POST /api/surfrider/securite` | Titulaire du compte | Ses sessions, clés, messages et premiers pas |
| `GET /api/cron/acces` | Secret d’ordonnanceur | Échéances réelles |
| `GET/POST /api/acces/sandbox` | Administration | Démonstration isolée |

L’ancien DELETE Équipe renvoie 410 et dirige vers le départ contrôlé. L’ancien ajout direct devient une demande, sans mot de passe provisoire. Le bootstrap du premier administrateur utilise une clé opérateur en production et un verrou unique en base.

## Concurrence, mails et purge

Une décision filtre sur identifiant, état et version. L’activation filtre sur l’empreinte, l’expiration et l’état invité, puis écrit l’état actif et retire le secret en une opération. L’expiration des sessions est vérifiée à la lecture, sans dépendre du délai de nettoyage TTL de MongoDB.

Les notifications sont identifiées par événement et destinataire. Les messages ordinaires échoués peuvent être réessayés. La transmission manuelle peut être autorisée explicitement par `AUTH_MANUAL_INVITES=1` ; le lien est alors affiché une seule fois à l’administrateur réauthentifié et doit être remis par un canal de confiance. Elle ne prouve pas la propriété d’une adresse e-mail.

Les secrets d’invitation ne sont pas conservés dans les aperçus : après un échec, l’administrateur renouvelle l’invitation. Une outbox chiffrée et un suivi de délivrabilité seraient une évolution. Il ne faut pas promettre un envoi externe « exactement une fois » : la fenêtre d’idempotence du fournisseur et une panne au mauvais moment peuvent encore imposer une réconciliation.

La suspension est vérifiée avant l’authentification, puis le worker nettoie les sessions et transmet les responsabilités. La purge possède un bail pour éviter deux exécutions concurrentes ; ses opérations doivent rester réexécutables. Les suppressions multi-collections ne sont pas une transaction globale : le rapport n’est créé qu’après le nettoyage prévu. Une réconciliation plus complète des erreurs et des volumes reste utile avant exploitation à grande échelle.

Le service Docker `access-worker` fourni traite les échéances chaque minute, avec heartbeat et arrêt propre. En local, `npm run access:worker` lance le même traitement. La route de cron authentifiée permet une autre infrastructure ; le worker ne démarre qu’au lancement de la commande ou du déploiement, pas à la lecture de cette étude. Les rappels déjà traités sortent du lot pour laisser progresser les comptes suivants.

## Démonstration sur le même moteur

[lifecycle-context.ts](../../src/lib/lifecycle-context.ts) fournit un contexte asynchrone limité au cycle de vie : base et heure. La production emploie la base et l’heure réelles. La route sandbox dérive un nom de base préfixé `ecume_lifecycle_demo_` à partir du compte administrateur, refuse toute collision avec la base réelle et y crée uniquement des personnages fictifs.

Le scénario appelle `requestAccess`, `decideAccess`, `activateAccess`, `planDeparture` et `processLifecycleDue`. Il avance jusqu’à la coupure, J−7, J−1 et la purge. Tous les envois externes y sont désactivés. L’authentification ordinaire n’utilise jamais ce contexte : aucune horloge virtuelle ne prolonge une vraie session ou ne permet une connexion aux personnages fictifs.

L’utilisateur MongoDB doit pouvoir créer/utiliser cette base séparée. Si son rôle de déploiement l’interdit, la démonstration doit recevoir un client MongoDB dédié ou une instance de démonstration, sans élargir silencieusement les droits de production. Les bases de scénario contiennent uniquement des données fictives et sont réinitialisables par leur administration propriétaire.
