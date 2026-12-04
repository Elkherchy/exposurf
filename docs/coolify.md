# Déployer Écume et ses notifications sur Coolify

Le dépôt contient trois cibles Docker : `web` pour Next.js, `worker` pour les notifications push et `access-worker` pour les échéances des comptes. Elles utilisent **la même base MongoDB Atlas existante**. Aucun service MongoDB local n’est créé par Compose. Les abonnements et échéances survivent aux redémarrages et aux déploiements.

## Préparer les variables

1. Renseigner `MONGODB_URI` avec le lien Atlas et `MONGODB_DB` avec le nom de la base utilisée par le projet. Autoriser l’adresse IP du serveur Coolify dans Atlas.
2. Renseigner `SITE_URL` avec le domaine HTTPS de l’application et `SITE_CONTACT_EMAIL` avec une adresse de contact.
3. En local, exécuter `npm run push:setup`. La commande ajoute les valeurs VAPID dans `.env.local`, sans les afficher et sans remplacer une paire déjà présente.
4. Copier les valeurs de `.env.local` dans les variables **runtime** de Coolify : `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. Garder les mêmes clés pour `web` et `push-worker`, ainsi qu’entre les déploiements. Ne pas utiliser `NEXT_PUBLIC_` pour la clé privée.

Le service web reprend également les variables d’authentification existantes : `AUTH_SETUP_SECRET`, `AUTH_RESEND_API_KEY`, `AUTH_MAIL_FROM` et `CRON_SECRET` selon les fonctions utilisées. `AUTH_ORIGIN` prend la valeur de `SITE_URL` par défaut ; elle peut être renseignée explicitement avec l’origine HTTPS exacte des clés d’accès.

`.env.example` liste les variables. Les fichiers `.env*` sont exclus de l’image Docker et du dépôt. Les images se construisent sans URI Atlas et sans clé privée : ces valeurs sont lues au démarrage.

## Configurer l’application

- Ajouter une application depuis le dépôt Git dans Coolify, choisir le build **Docker Compose**.
- Si le dépôt contient directement `package.json`, définir le répertoire de base sur `/`. Si le dépôt englobe `ni_2026/`, utiliser `/ni_2026`.
- Définir le fichier Compose sur `/docker-compose.yml` par rapport à cette base.
- Dans les variables d’environnement, ajouter les valeurs ci-dessus. `PUSH_CRON_SECRET` est facultatif pour le worker ; il sert uniquement à appeler manuellement la route de traitement.
- Associer le domaine HTTPS au service **web**, port interne **3000**. Le worker n’a ni domaine ni port public.
- Déployer les trois services. Aucun cron Coolify supplémentaire n’est nécessaire : le worker traite la file toutes les minutes.

Guide officiel : [Docker Compose dans Coolify](https://coolify.io/docs/applications/builds/docker-compose).

Le Dockerfile conserve `.next/cache` dans un cache BuildKit dédié `ecume-next-build`, partagé sous verrou par les trois cibles. Turbopack et le contrôle TypeScript peuvent réutiliser leurs résultats entre les déploiements ; la compilation et la vérification des types restent exécutées à chaque build. Le premier build de ce cache est complet. Les variables runtime et les données Atlas n’y sont pas copiées.

Les images des workers utilisent le manifeste et le verrou de `docker/workers/` : uniquement MongoDB, Web Push et Zod avec leurs dépendances transitives. Next.js, React et HeroUI restent dans les dépendances de compilation et dans le serveur web standalone, sans être copiés dans les images des workers. Les versions du runtime doivent rester alignées sur le verrou principal quand ces trois dépendances sont mises à jour. Le runtime minimal installé mesure environ 17 Mo ; les couches de base Node sont partagées entre les services.

## Vérifier

- `GET /api/health` renvoie `200` si Next.js atteint Atlas.
- Le worker devient sain après son premier passage et écrit une ligne `push_tick` par minute, sans endpoint ni clé ni donnée de santé.
- Dans **Mon espace**, activer les notifications pour cet appareil. Sur iPhone/iPad, installer d’abord l’application sur l’écran d’accueil et l’ouvrir depuis cette icône.
- Terminer une vraie session avec le chronomètre : sa sortie est enregistrée via `POST /api/session-drafts`. Fermer l’application. À partir de 15 minutes après la sortie, le worker envoie le rappel si la fiche reste incomplète.
- Les suivis à 24 h et 48 h sont envoyés uniquement avec consentement santé. Ils sont annulés après la réponse correspondante ou le retrait du consentement. Un clic ouvre la bonne session, y compris après la fermeture de l’application.
- `GET /api/push` indique le nombre d’appareils, les rappels en attente et le dernier passage du worker ; `GET /api/push/reminders` liste les échéances personnelles. Ces deux routes nécessitent le cookie du profil.
- `GET /api/openapi` décrit les API publiques, personnelles et Surfrider.

Le worker relève les échéances à la minute près. La réception dépend également du navigateur, des réglages système, de la connexion et du service push : aucune réception à la seconde ni sous un navigateur explicitement désactivé par le système n’est garantie. En sortie hors ligne, la session doit être synchronisée avant que le serveur puisse planifier les rappels.

## Tests et diagnostic

```bash
npm test
npm run typecheck
npm run build
npm run build:worker
# Avec l’URI distincte d’un serveur MongoDB jetable réservé aux tests :
PUSH_TEST_MONGODB_URI=mongodb://127.0.0.1:PORT_TEST npm run test:push:integration
```

Le test d’intégration exige `PUSH_TEST_MONGODB_URI`, distinct de `MONGODB_URI`, sur un serveur jetable réservé aux tests. Il utilise des bases temporaires `ecume_push_qa_*`, supprimées à la fin. Il teste les délais, la concurrence, les relances, le consentement et les abonnements expirés avec un transport fictif ; il n’envoie aucun push réel et ne se connecte pas à l’Atlas de l’application.

Pour un passage manuel du worker, dans son conteneur :

```bash
node worker.mjs --once
```

La route `POST /api/push/dispatch` offre le même traitement, protégée par `Authorization: Bearer <PUSH_CRON_SECRET>`. Son utilisation est facultative avec le worker Docker. Ne pas placer ce secret dans une URL ou dans un client navigateur.

## Données et livraison

- Collections Atlas : `push_subscriptions`, `session_drafts`, `push_jobs`, `push_deliveries`, `push_worker`.
- Identifiants déterministes et prises de bail atomiques pour empêcher deux workers de traiter normalement le même rappel. Reçus par appareil pour ne pas retenter ceux déjà livrés. Un tag stable regroupe les éventuelles redélivrances après une interruption réseau ambiguë.
- Réessais des erreurs temporaires ; suppression des abonnements répondant `404`/`410`.
- Les messages ne contiennent aucun symptôme, diagnostic ou pseudo.
- Les anciennes réponses J+3 restent reconnues ; une session de montre simulée ne génère aucun rappel réel.
- La suppression du profil efface aussi les abonnements, brouillons et rappels ; l’export personnel inclut les échéances, sans les clés de chiffrement des appareils.
- Les brouillons expirent après sept jours et les traces techniques après trente jours suivant la fin de validité du rappel.
- Les données de démo restent disponibles explicitement dans l’espace Surfrider, mais sont masquées par défaut.


## Cycle de vie des comptes — FläktGroup

Le service `access-worker` exécute les coupures, rappels et purges à la minute, sans dépendre des clés VAPID. Il ne publie aucun port. La route de cron protégée reste une alternative si ce service n’est pas utilisé ; éviter deux planificateurs inutilement.

- `AUTH_ORIGIN` doit correspondre au domaine HTTPS exact ; `AUTH_SETUP_SECRET` protège le premier compte responsable.
- Configurer `AUTH_RESEND_API_KEY` et `AUTH_MAIL_FROM` pour transmettre les invitations et permettre la récupération par e-mail.
- Sinon, `AUTH_MANUAL_INVITES=1` permet à un administrateur réauthentifié de copier une invitation une seule fois, à remettre par un canal de confiance. Ce mode ne vérifie pas à lui seul la propriété d’une adresse. Les comptes rendus restent dans la boîte Écume.
- Le mode Démonstration emploie une base préfixée `ecume_lifecycle_demo_`, distincte de la base opérationnelle. L’utilisateur Atlas doit avoir le droit de l’utiliser ; ne pas élargir ses droits sans examiner le déploiement.
- Vérifier la politique de conservation avant toute mise en service : les 30/90 jours fournis sont des exemples. La coupure est contrôlée à chaque requête, même si le worker est retardé.

Vérifier que le conteneur `access-worker` est sain et produit `access_tick`, sans identité ni secret dans les logs. Le heartbeat est rafraîchi seulement après un passage réussi. Le rapport de purge est limité à la base opérationnelle et ne couvre pas à lui seul les sauvegardes ou les prestataires.
