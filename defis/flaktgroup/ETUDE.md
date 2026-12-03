# Étude — Équipage dans Écume

Mise à jour : 3 décembre 2026. Les choix proposés sont distingués des fonctions développées. Les références sont regroupées dans [SOURCES.md](SOURCES.md).

## 1. Comprendre le défi

L’énoncé fourni par l’utilisateur et la fiche officielle visent un parcours complet à plusieurs acteurs. Six éléments structurent la réponse : arrivée avec validation par un autre rôle et pause possible ; suivi en temps réel ; récapitulatif et prise en main ; fermeture planifiée avec conservation choisie et rappel ; accessibilité ; explication des choix. Le contexte matériel et international donne des pistes de différenciation. Aucun barème détaillé n’est publié dans la fiche consultée.

Le point déterminant est la continuité entre les étapes. Une belle connexion ne suffit pas si le compte reste ouvert après le départ, si une demande disparaît en pause ou si personne ne sait à qui revient l’action suivante.

## 2. L’application concernée

Écume observe les conditions de l’eau et les sessions nautiques. Deux populations restent distinctes :

| Population | Identité | Parcours |
| --- | --- | --- |
| Surfeurs | Profil pseudonyme, cookie existant | Consultation, déclaration, consentements et suppression de leurs données selon le parcours existant |
| Équipe Surfrider | Compte nominatif, rôle et sessions serveur | Demande, validation, activation, accès aux outils, départ |

Équipage s’applique à la seconde population. Les observations de santé ne sont jamais nécessaires pour décider une habilitation. Aucun score de santé, de surf ou de productivité n’est utilisé pour accepter un membre.

## 3. Audit du point de départ

La première étude proposait déjà une architecture détaillée. La lecture du code avant développement montrait :

- `staff.ts` : rôles administrateur/analyste, mots de passe scrypt, sessions MongoDB, verrouillage après échecs.
- Ajout direct d’un membre avec mot de passe choisi par l’administrateur.
- Retrait immédiat d’un membre, sans départ planifié.
- Aucun état d’invitation ni workflow d’accès dans les fichiers inspectés.

L’implémentation ajoutée remplace les deux derniers parcours. Les autres travaux du projet, réalisés en parallèle, sont conservés. Le nom historique de la base n’est pas une marque visible et n’est pas changé par cette fonctionnalité.

## 4. Personnages et responsabilités

| Acteur | Responsabilité | Limite |
| --- | --- | --- |
| Demandeur | Fournir nom, e-mail et antenne ; suivre ; répondre à une question | Ne choisit pas ses droits effectifs |
| Administrateur demandeur | Préparer l’arrivée d’un collègue | Ne valide pas sa propre demande |
| Administrateur décideur | Vérifier l’identité et la mission, décider, inviter, organiser le départ | Motif obligatoire pour attente, refus et pause ; confirmation de son mot de passe |
| Nouveau membre | Utiliser son invitation, choisir sa phrase secrète, prendre ses repères | Aucun accès avant activation |
| Responsable de reprise | Reprendre le suivi des dossiers du partant | Administrateur actif dans la première version |
| Ordonnanceur | Traiter les échéances et réessayer les notifications ordinaires | Appel authentifié ; heure réelle seulement |

Le rôle connecté « référent d’antenne » et les restrictions géographiques détaillées restent une évolution. Les libellés d’antenne ne constituent pas actuellement une barrière d’autorisation sur les données métier : le périmètre des analystes reste celui de l’application existante.

## 5. Parcours d’arrivée

1. Le membre envoie une demande, sans mot de passe. Une réponse neutre évite de révéler qu’une adresse possède déjà un compte.
2. Le nouveau dossier est affecté à un administrateur existant, avec échéance indicative de 48 h. Une notification lui est préparée.
3. L’administration démarre explicitement l’état En cours, puis examine le dossier. Elle peut demander une précision, le refuser ou le mettre en pause. Une pause indique un motif et une date de réexamen.
4. La réception d’un kit ne vaut pas approbation automatique : le responsable reprend l’examen, puis valide explicitement.
5. La validation génère une invitation de 72 h. Un nouvel envoi invalide la précédente. En production, l’envoi configuré transmet le secret seulement au membre.
6. L’activation consomme le secret de façon atomique, définit le mot de passe, prend acte de la charte et ouvre une session.
7. La page Bienvenue présente les premiers pas : confidentialité, phrase secrète, spots, indicateurs et compte. Les dernières tâches sont déclarées terminées par le membre, pas prétendument détectées automatiquement.

Un administrateur qui a initié une demande doit la faire valider par un collègue. Il n’existe pas d’exception silencieuse « un seul admin ». Une demande publique peut être validée par le premier administrateur, qui est un acteur distinct. Le premier compte responsable relève d’un bootstrap séparé et verrouillé.

## 6. Suivre sans inquiétude

Le suivi montre le statut, la prochaine action, les échéances et une chronologie. Le code de suivi n’est connu que de son détenteur ; le serveur n’expose ni l’e-mail ni l’identité interne du responsable. Son accès est limité dans le temps.

La première version utilise une actualisation toutes les cinq secondes lorsque l’onglet est visible. Elle présente une faible latence, sans prétendre être un flux instantané : SSE constitue une évolution. Une version permet de n’annoncer que les changements utiles au lecteur d’écran. Une erreur réseau conserve le dernier état connu.

En attente signifie qu’une réponse du membre est attendue. En pause signifie qu’un prérequis doit être réexaminé par l’équipe. Les textes expliquent la différence.

## 7. Authentification moderne et contrôlable

Les passkeys WebAuthn sont proposées à la connexion. Leur enregistrement nécessite une session valide et une nouvelle confirmation du mot de passe. Le serveur vérifie l’origine configurée, le domaine du service, un défi lié au navigateur, sa durée de vie, sa consommation unique et la vérification de l’utilisateur par l’authentificateur. La clé publique est conservée, jamais l’empreinte digitale.

Le mot de passe demeure un moyen de connexion et de récupération. Il comporte au moins 15 caractères pour les nouveaux choix, accepte le collage et les gestionnaires, et utilise un hachage scrypt versionné. Les anciens hachages restent vérifiables pour préserver les comptes existants. La petite liste locale de phrases très courantes n’est pas une base exhaustive de mots de passe compromis.

Une connexion par passkey résiste à certaines attaques de phishing liées au mot de passe ; le maintien d’un secours par mot de passe et e-mail signifie que l’ensemble du compte n’est pas soumis à une politique de passkey obligatoire. Une politique renforcée pour l’administration, avec récupération adaptée, est dans le catalogue. Aucun niveau NIST ou certificat n’est revendiqué.

Les sessions serveur ont un secret aléatoire dont seule l’empreinte est stockée. Elles expirent après 30 min d’inactivité ou 12 h au maximum. Chaque requête vérifie aussi l’état du compte, sa version d’authentification et sa date de départ. Le membre peut fermer ses autres sessions. La limitation des tentatives est partagée en base ; les calculs lourds sont bornés par processus.

## 8. Un départ en trois temps

**Préparer.** L’administrateur choisit la date de coupure, le responsable de reprise et une durée de conservation. Une conservation longue nécessite un motif. La chronologie est affichée avant confirmation. Un départ futur peut être annulé.

**Couper.** Dès l’instant prévu, les vérifications serveur refusent la connexion et les anciennes sessions, même si le cron n’est pas encore passé. Le traitement d’échéance marque ensuite le compte suspendu, ferme les sessions et réaffecte les dossiers dont il était responsable. La révocation urgente est aussi disponible.

**Purger.** Des rappels sont préparés pour l’administration et le responsable de reprise à J−7 et J−1. La purge retire le compte, les sessions, les clés, les défis et les notifications associées de la base opérationnelle. Un rapport technique de portée limitée est conservé avec une durée propre. L’absence de réponse à un rappel ne prolonge pas les accès.

La première version refuse le départ d’un administrateur par ce formulaire. Il faut d’abord concevoir un transfert de responsabilité protégeant le dernier compte responsable ; ce refus est préférable à une auto-validation cachée ou à un décompte non atomique des administrateurs.

## 9. Conservation et confidentialité

Les 30/90 jours illustrent deux choix de démonstration. Ils ne sont pas imposés par le RGPD. La politique réelle doit justifier les durées par catégorie et finalité. Les demandes non activées ont aussi une échéance, afin de ne pas rester indéfiniment en base.

Le journal opérationnel reste une donnée personnelle tant qu’une personne peut être retrouvée. Un identifiant remplacé par un alias n’est pas automatiquement anonyme. Le rapport de purge ne prouve pas un effacement de toutes les sauvegardes ou des systèmes d’un prestataire. Il décrit précisément son périmètre.

Le relais concerne les missions et les notifications professionnelles d’Écume. Il n’ouvre aucune messagerie personnelle et ne copie pas indistinctement une boîte professionnelle. Une véritable intégration de messagerie exigerait un cadre et des droits propres.

La base légale de gestion des accès doit être déterminée pour le déploiement ; elle ne suffit pas à autoriser les traitements de santé. Portabilité, effacement, registre, éventuelle AIPD et conditions d’hébergement sont à examiner avec le défi Conforme by design. La région de la base et des fonctions n’a pas été vérifiée par cette étude.

## 10. Direction visuelle et accessibilité

La connexion reprend Écume : fond bleu profond, halos de couleur, écume turquoise, grande typographie et formulaire clair. Aucune image de fond n’est requise. Les effets décoratifs suivent la préférence de mouvement réduit. Le module de gestion privilégie les actions, le texte et les échéances plutôt qu’une animation continue.

La cible est WCAG 2.2 AA. À vérifier sur chaque parcours : clavier, focus visible, absence de piège, zoom/reflow, statuts compréhensibles sans couleur, labels, erreurs et annonces pertinentes. Un composant HeroUI, un bon Lighthouse ou l’absence de problème axe ne remplacent pas les essais humains. Le tableau de recette distingue tests automatisés et contrôles encore à exécuter.

## 11. Risques et réponses

| Risque | Réponse actuelle | Suite utile |
| --- | --- | --- |
| Décisions simultanées | Version attendue dans le filtre de mise à jour | Diff lisible du changement concurrent |
| Invitation ouverte par un robot de mail | Un GET n’active rien ; action POST explicite | Essais avec les clients mail réels |
| Cron arrêté | Coupure des accès vérifiée à chaque requête | Supervision et alerte sur retard de purge |
| Fournisseur mail absent | Simulation locale clairement indiquée ; invitation bloquée en production sans configuration | Domaine d’envoi, délivrabilité et procédure de reprise |
| Envoi échoué après décision | Échec visible ; renouvellement invalide l’ancien lien | Outbox chiffrée pour réessayer aussi les secrets |
| Délai d’un index TTL | Contrôles explicites d’expiration et d’état | Mesure du retard de nettoyage |
| Trop de fonctionnalités | Catalogue séparé du périmètre développé | Sélection par preuve visible et utilité |
| Tests sur la mauvaise base | Test d’intégration limité à l’adresse locale et à une base créée avec UUID | CI avec instance MongoDB dédiée |

## 12. Ce qui différenciera la présentation

Montrer les deux côtés du dossier, une véritable pause, le refus de l’auto-validation et une invitation qui ne peut servir deux fois. Puis montrer un départ dont la session cesse de fonctionner à la date prévue. La simulation utilise les vraies fonctions sur une base fictive isolée ; les tests établissent aussi le comportement de l’authentification et l’isolation des horloges. Les deux sont explicitement séparés.

Les 200 idées, leur preuve observable et les prochaines priorités figurent dans [IDEES.md](IDEES.md) et [BACKLOG.md](BACKLOG.md).
