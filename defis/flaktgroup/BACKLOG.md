# Backlog — du socle à la démonstration

Le catalogue décrit des possibilités. Ce fichier suit les lots qui peuvent être évalués. « Implémenté » décrit le code ; les preuves d’exécution figurent dans [RECETTE-ET-DEMO.md](RECETTE-ET-DEMO.md).

## Lots du parcours actuel

| Lot | Contenu | Critère de fin |
| --- | --- | --- |
| A — Moteur | États, rôles, version, pause explicite | Transition interdite refusée ; deux décisions ne s’écrasent pas |
| B — Demande | Formulaire, suivi secret, auto-actualisation et réponse | Le demandeur voit une décision sans recharger |
| C — Validation | Examen, attente, pause, refus, validation distincte | Auto-validation refusée aussi par API |
| D — Activation | Invitation temporaire, charte, secret choisi par le membre | Un lien ne peut être consommé deux fois |
| E — Accueil | Récapitulatif aux acteurs, boîte personnelle, premiers pas | Le responsable voit son propre message sans secret |
| F — Auth | Passkeys, sessions révocables, récupération, bootstrap protégé | Domaine incorrect, session coupée et secret périmé refusés |
| G — Départ | Planification, conservation, reprise, rappels, purge | Le compte finit réellement supprimé de la base concernée |
| H — Présentation | Interface Écume, scénario sur moteur isolé, choix de conception | Parcours complet présentable en 120 s |

Le départ d’un administrateur, le rôle référent d’antenne et l’isolation des données par antenne ne font pas partie du socle actuel. Il n’existe pas de modèle RH complet ni de gestion d’investissement réellement intégrée.

## À terminer pour une mise en service réelle

1. Définir l’origine HTTPS, le secret opérateur et les paramètres de déploiement.
2. Choisir le canal d’invitation : fournisseur d’envoi ou transmission manuelle explicitement configurée ; vérifier l’identité du destinataire et le domaine d’envoi.
3. Déployer le service Docker `access-worker` fourni, ou un ordonnanceur authentifié appelant la route de cron. Vérifier sa fréquence, ses échecs et le retard de purge. Un traitement manuel n’est pas une exploitation automatique.
4. Déterminer les durées par catégorie, les responsabilités, les sauvegardes et la documentation d’information réelle. Les valeurs 30/90 restent des exemples.
5. Terminer les essais clavier, lecteur d’écran, reflow et contrastes ; corriger les écarts avant de déclarer une conformité.
6. Vérifier la connexion WebAuthn avec de vrais appareils et le domaine HTTPS final. Les tests de signatures ne remplacent pas un essai Touch ID/clé physique.
7. Le GIF de 85 secondes est fourni dans `media/`. Préparer le lien public et des comptes de jury dédiés à des données synthétiques, sans publier de véritables mots de passe d’administration.

## Prochaines améliorations utiles

| Ordre | Proposition | Dépendance | Effort indicatif |
| --- | --- | --- | --- |
| 1 | Revue des habilitations et séparation gestion d’accès / santé | Matrice de permissions | 1–2 jours |
| 2 | Rôle référent et filtrage serveur par antenne | Autorisations sur toutes les lectures/exports | 2–4 jours |
| 3 | Budget et kit de prélèvement liés à la pause | Modèle de ressource et propriétaire | 0,5–1 jour |
| 4 | Mes actions, suppléance et escalades | Échéances et notifications fiables | 1–2 jours |
| 5 | Gabarits multilingues et rappels en heure locale | Relecture et tests de fuseaux | 1–2 jours |
| 6 | Outbox chiffrée et rapprochement de délivrabilité | Fournisseur et clé de chiffrement gérée | 1–2 jours |
| 7 | Récupération renforcée et politique passkey des admins | Procédure de secours testée | 1–3 jours |
| 8 | Supervision et réconciliation des purges interrompues | Exploitation et alertes | 1–2 jours |

Estimations pour une personne connaissant le projet, hors délais de configuration externe ; pas un engagement de réalisation pendant la nuit.

## Arbitrage pour le concours

Ne pas retirer la pause, le contrôle d’un autre acteur, le rappel, la suppression effective ou les essais clavier pour ajouter une animation. Si le temps manque, couper d’abord les intégrations externes, les statistiques de pilotage, SSE et les traductions supplémentaires. Conserver un parcours court, vérifiable et honnêtement présenté.
