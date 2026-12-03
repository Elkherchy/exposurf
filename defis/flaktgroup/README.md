# FläktGroup — Jour 1 → Dernier jour

**Écume · Équipage · Étude et développement du 3 décembre 2026.**

[Fiche officielle](https://www.nuitdelinfo.com/defis/01a22cb7-8fff-70d1-80b1-32f1b9d8f2d3) · EPSI Lille · Ergonomie / Accessibilité.

Équipage accompagne les bénévoles et le personnel de l’Espace Surfrider, de la demande d’accès au départ. Les surfeurs gardent leur profil pseudonyme distinct.

**Démonstration capturée : [GIF du parcours complet — 85 secondes](media/ecume-flaktgroup-demo.gif).** Les personnages sont fictifs, les opérations utilisent le moteur réel dans une base isolée.

## Le dossier

| Document | Contenu |
| --- | --- |
| [ETUDE.md](ETUDE.md) | Besoin, adaptation à Écume, parcours, état réel et limites |
| [IDEES.md](IDEES.md) | **200 idées**, 20 thèmes, priorité, effort et résultat observable |
| [ARCHITECTURE.md](ARCHITECTURE.md) | États, sécurité, données, routes et automatisation |
| [BACKLOG.md](BACKLOG.md) | Livraison actuelle, prochaines améliorations et dépendances |
| [RECETTE-ET-DEMO.md](RECETTE-ET-DEMO.md) | Tests, vérifications manuelles et présentation au jury |
| [SOURCES.md](SOURCES.md) | Sources officielles et portée des références |
| [CHOIX-DE-CONCEPTION.md](CHOIX-DE-CONCEPTION.md) | Explication de conception pour le rendu |

## Voir dans l’application

- `/surfrider/connexion` : connexion par passkey ou mot de passe.
- `/rejoindre` : demande d’accès ; `/suivi#secret` : suivi personnel actualisé.
- `/activer#secret` : activation après validation ; `/recuperer` : récupération par e-mail configuré.
- `/surfrider/equipe` : demandes, décisions, membres, départs, courriers et simulation.
- `/surfrider/bienvenue` : prise en main ; `/surfrider/compte` : clés d’accès et sessions.

Les fragments `#secret` sont capturés puis retirés de l’URL. Ils ne sont pas des identifiants publics. Le suivi ne donne aucun accès aux observations ou aux fonctions d’administration.

## Ce qui est développé et ce qui reste à configurer

Le code comprend le workflow de validation, les invitations temporaires, les passkeys, les sessions révocables, le départ avec coupure à date et le traitement des rappels/purges. Les courriers sont **simulés en local** sans fournisseur ; les invitations réelles exigent une configuration d’envoi. La simulation appelle le même moteur dans une base distincte avec une horloge propre ; elle n’accélère jamais la base ou l’authentification réelles.

Avant un usage réel : configurer `AUTH_ORIGIN`, la clé d’installation et le canal d’invitation ; déployer le service `access-worker` fourni ; arrêter une politique de conservation adaptée ; terminer la recette d’accessibilité. Ce dossier ne revendique ni certification de sécurité, ni conformité WCAG/RGPD acquise, ni supériorité universelle en « 2027 ».

Le catalogue propose des évolutions : ses 200 idées ne sont pas toutes implémentées. Le [backlog](BACKLOG.md) distingue les deux.
