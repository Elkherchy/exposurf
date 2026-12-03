# 200 idées pour FläktGroup dans Écume

**Catalogue de propositions, pas liste de fonctions toutes livrées.** Voir [BACKLOG.md](BACKLOG.md) pour l’état réel.

P0 : socle du parcours ou de sa sécurité. P1 : prochaine amélioration. P2 : évolution. P3 : intégration à cadrer. Effort marginal après le socle : S ≈ 15–45 min ; M ≈ 1–3 h ; L ≈ 3–8 h ; XL : plusieurs jours. Estimations à revoir selon les tests, dépendances et compétences ; les P0 se regroupent dans les mêmes composants.

Sélection de démonstration : F011, F021, F031, F041, F045, F051, F071, F101, F105, F114, F181 et F186. Aucune technologie ou fonctionnalité ne garantit à elle seule une première place.

## Demander à rejoindre l’équipage

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F001 | Demande courte : nom, e-mail, antenne ; éviter les données inutiles | P0 | M | Une demande sans mot de passe |
| F002 | Demande préparée par un collègue, sans auto-validation | P0 | M | Deux acteurs différents dans l’historique |
| F003 | Relecture avant l’envoi, avec modification immédiate | P1 | S | Corriger sans ressaisir |
| F004 | Brouillon local volontaire et effaçable, sans secret | P2 | M | Reprendre puis supprimer le brouillon |
| F005 | Date d’arrivée souhaitée pour préparer les accès | P1 | S | Échéance affichée au décideur |
| F006 | Mission choisie dans un petit catalogue d’activités | P1 | M | Le dossier explique l’accès demandé |
| F007 | Accès temporaire avec fin de mission proposée dès l’arrivée | P1 | M | Départ proposé sans rappel humain |
| F008 | Préférence de contact et langue sans collecter de téléphone | P2 | S | Récapitulatif adapté au destinataire |
| F009 | Accusé de réception neutre si l’adresse existe déjà | P0 | S | Aucune existence de compte révélée |
| F010 | Annulation volontaire d’une demande encore non validée | P1 | M | Le code ne peut plus être activé |

## Décider avec un autre acteur

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F011 | État En cours d’examen distinct de Demande envoyée | P0 | S | La frise montre une prise en charge |
| F012 | Accepter, refuser, attendre et mettre en pause par actions explicites | P0 | M | Quatre issues réellement persistées |
| F013 | Motif compréhensible pour les décisions négatives | P0 | S | La personne sait quoi corriger |
| F014 | Refus serveur de l’auto-validation, même par requête forgée | P0 | M | Réponse 403 et aucun changement |
| F015 | Responsable de dossier nommé et prochaine échéance | P0 | M | Aucun dossier ouvert sans affectation |
| F016 | Prise en charge volontaire d’un dossier non assigné | P1 | M | Changement de responsable journalisé |
| F017 | Réaffectation avec motif et notification du nouveau responsable | P1 | M | Aucun transfert silencieux |
| F018 | Comparaison de version contre deux décisions simultanées | P0 | M | Une seule écriture gagne |
| F019 | Escalade vers un suppléant si la décision tarde | P1 | M | L’action dépasse le responsable absent |
| F020 | Deuxième approbation pour une élévation de privilèges | P2 | L | Aucun rôle sensible accordé seul |

## Matériel et prérequis

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F021 | Pause avec motif et date de réexamen obligatoires | P0 | S | Le blocage est visible et daté |
| F022 | Reprise explicite après vérification du prérequis | P0 | S | Le calendrier ne valide rien seul |
| F023 | Fiche de besoin de kit reliée au dossier | P1 | M | Le matériel manquant est identifié |
| F024 | Demande de budget fictive avec montant et responsable | P1 | M | La pause déclenche une action concrète |
| F025 | Checklist kit, charte et formation selon la mission | P1 | M | Les prérequis varient de façon lisible |
| F026 | Confirmation de réception du kit par le membre | P2 | M | Deux événements achat et réception |
| F027 | Proposition d’un kit de prêt pour une mission urgente | P2 | M | Une solution temporaire reste tracée |
| F028 | Stock minimal par antenne, sans achat automatisé | P2 | L | Une rupture est signalée à l’équipe |
| F029 | Attestation de formation avec date de révision | P2 | M | Une formation expirée est visible |
| F030 | Renouvellement motivé d’une pause avec plafond de durée | P1 | M | Aucun dossier en pause indéfiniment |

## Suivre le dossier

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F031 | Suivi personnel protégé par un secret aléatoire | P0 | M | Un identifiant deviné ne suffit pas |
| F032 | Frise sémantique des étapes avec état courant en texte | P0 | M | Lecture linéaire au clavier et lecteur |
| F033 | Actualisation automatique quand l’onglet est visible | P0 | S | Décision visible sans recharger |
| F034 | Annonce aria-live seulement lorsque l’état change | P0 | S | Aucune répétition à chaque requête |
| F035 | Afficher qui doit agir sans dévoiler ses données privées | P1 | S | Rôle et échéance suffisent au suivi |
| F036 | Conserver le dernier état connu lors d’une panne réseau | P0 | S | L’erreur ne vide pas le dossier |
| F037 | Date absolue et relative pour la prochaine étape | P1 | S | Pas d’ambiguïté sur demain |
| F038 | Lien de suivi copiable avec message de confidentialité | P1 | S | Une confirmation de copie est annoncée |
| F039 | Flux SSE avec reconnexion et reprise après déconnexion | P2 | L | Une coupure ne perd pas l’état |
| F040 | Historique public séparé des notes internes | P1 | M | Une note réservée reste privée |

## Inviter et activer

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F041 | Invitation à usage unique avec expiration côté serveur | P0 | M | Un second usage échoue |
| F042 | Empreinte seule du jeton dans le dossier | P0 | S | La base ne révèle pas le lien |
| F043 | Renouvellement invalidant immédiatement l’ancien lien | P0 | M | Seule la dernière invitation fonctionne |
| F044 | Aucune activation lors d’un simple GET de robot mail | P0 | S | L’ouverture ne crée pas de session |
| F045 | Récapitulatif distinct pour le membre et son responsable | P0 | M | Le secret reste réservé au membre |
| F046 | Écran de lien expiré avec démarche de renouvellement claire | P1 | S | Pas d’impasse ni de détail technique |
| F047 | Charte compréhensible au moment de l’activation | P0 | S | Engagement personnel explicitement accepté |
| F048 | Prévisualisation des droits avant confirmation | P1 | S | Le membre connaît son périmètre |
| F049 | Rappel d’invitation non utilisée avant expiration | P1 | M | Le membre reçoit une relance utile |
| F050 | Invitation valable uniquement pour la mission validée | P0 | M | Le client ne choisit pas son rôle |

## Authentification et récupération

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F051 | Connexion par passkey avec vérification de l’utilisateur | P0 | L | Une signature valide ouvre la session |
| F052 | Défi WebAuthn lié au navigateur, temporaire et consommé | P0 | M | Le défi rejoué est refusé |
| F053 | Origine et domaine attendus configurés côté serveur | P0 | S | Un autre site est refusé |
| F054 | Phrase secrète longue, collage et gestionnaire acceptés | P0 | M | Pas de règle de composition artificielle |
| F055 | Hachage versionné et compatibilité des comptes historiques | P0 | M | Une migration ne bloque pas les membres |
| F056 | Limitation des essais partagée entre les serveurs | P0 | M | Les compteurs ne dépendent pas du navigateur |
| F057 | Récupération neutre par secret court dans le temps | P0 | M | Le lien remplace un seul mot de passe |
| F058 | Nommage et retrait de ses propres clés d’accès | P1 | M | Le membre reconnaît son équipement |
| F059 | Clé secondaire recommandée pour éviter le verrouillage | P2 | M | Deux moyens de récupération sont documentés |
| F060 | Politique passkey obligatoire pour les administrateurs | P2 | L | Le secours est aussi protégé et testé |

## Prise en main

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F061 | Accueil adapté au rôle après l’activation | P0 | M | La première page sert la mission |
| F062 | Checklist courte avec progression conservée | P0 | M | La reprise garde les tâches terminées |
| F063 | Accès direct aux premiers spots à observer | P1 | S | Une tâche mène à une vraie page |
| F064 | Exemple d’indicateur expliqué dans son contexte | P1 | M | Le membre comprend son premier graphique |
| F065 | Mise au point de ses préférences avant les notifications | P1 | M | Les préférences sont modifiables ensuite |
| F066 | Référent d’accueil identifiable et joignable | P1 | S | La personne sait où demander de l’aide |
| F067 | Parcours reprenable sans pop-up bloquant | P0 | S | Sortir puis revenir reste possible |
| F068 | Mode découverte avec données clairement fictives | P2 | L | Aucune observation réelle altérée |
| F069 | Attestation de prise en main sans classement des personnes | P2 | S | Pas de compétition sur la vitesse |
| F070 | Bilan après sept jours avec question de difficulté | P2 | M | Une friction devient une action support |

## Droits et périmètres

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F071 | Rôle analyste attribué par défaut à une demande publique | P0 | S | Aucune auto-promotion administrateur |
| F072 | Autorisation vérifiée sur chaque page et API protégée | P0 | L | Une URL directe ne contourne pas les droits |
| F073 | Périmètre d’antenne appliqué aux requêtes de données | P1 | L | Un référent ne voit pas l’autre antenne |
| F074 | Séparer gérer les accès et consulter la santé | P1 | L | Les pouvoirs ne sont pas couplés |
| F075 | Rôle référent limité au suivi de ses membres | P1 | L | Il ne devient pas administrateur global |
| F076 | Accès d’invité à durée limitée pour une recherche | P2 | L | Expiration indépendante du contrat principal |
| F077 | Élévation temporaire avec motif et retour automatique | P2 | L | La permission sensible ne persiste pas |
| F078 | Revue périodique des habilitations par responsable | P2 | M | Les accès inutiles sont proposés à fermer |
| F079 | Inventaire lisible des permissions effectives | P1 | M | Chaque droit est expliqué en mots simples |
| F080 | Transfert protégé du dernier compte administrateur | P1 | L | Deux actions concurrentes ne ferment pas tout |

## Ne laisser personne sans responsable

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F081 | Tableau Mes actions trié par date et gravité | P1 | M | Chaque personne voit sa prochaine tâche |
| F082 | Suppléance planifiée pendant une absence | P1 | M | Les dossiers continuent sans partage de compte |
| F083 | Reprise des dossiers d’un membre à son départ | P0 | M | Aucun dossier affecté à un compte fermé |
| F084 | File des échéances dépassées avec action de reprise | P1 | M | Le retard est traité depuis la liste |
| F085 | Règle de relance puis escalade après délai | P1 | M | Le silence déclenche un autre responsable |
| F086 | Accusé de prise en charge explicite, distinct d’une lecture | P1 | M | Une ouverture de message ne vaut pas action |
| F087 | Calendrier collectif des arrivées et départs | P2 | M | L’équipe anticipe la charge réelle |
| F088 | Dossier sans responsable détecté par contrôle périodique | P1 | M | Une anomalie remonte sans attente humaine |
| F089 | Limite de charge et proposition de répartition | P2 | L | L’arbitrage reste une décision humaine |
| F090 | Accès dormant signalé, sans suppression punitive automatique | P2 | M | Le responsable confirme le besoin |

## Messages et notifications

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F091 | Boîte de réception Écume par destinataire | P0 | M | Le membre retrouve ses récapitulatifs |
| F092 | Boîte d’administration distinguant simulé et envoyé | P0 | M | La démo ne prétend pas avoir envoyé |
| F093 | Relance J−7 avant la purge définitive | P0 | M | Le responsable reçoit l’échéance précise |
| F094 | Rappel J−1 avec action de vérification de transmission | P1 | M | La prochaine action est claire |
| F095 | Envois ordinaires réessayés après panne du fournisseur | P0 | L | Un message ne disparaît pas sur erreur |
| F096 | Clé de déduplication stable par rappel et destinataire | P0 | M | Deux passages ne créent pas deux messages |
| F097 | Résumé quotidien pour limiter la fatigue de notification | P2 | M | Plusieurs événements deviennent un récapitulatif |
| F098 | Préférences par canal pour les messages facultatifs | P2 | M | Les alertes obligatoires sont expliquées |
| F099 | Gabarits texte et HTML accessibles, sans pixels de suivi | P1 | M | Le contenu reste lisible sans image |
| F100 | Accusés de réception et erreurs de délivrabilité visibles | P2 | L | Accepté par API ne devient pas reçu |

## Organiser le départ

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F101 | Date de coupure future plutôt qu’effacement immédiat | P0 | M | Le calendrier est confirmé avant l’action |
| F102 | Aperçu de la coupure, des rappels et de la purge | P0 | S | Le décideur comprend les dates |
| F103 | Responsable de reprise actif choisi explicitement | P0 | M | Les missions ont un destinataire valide |
| F104 | Annulation d’un départ tant que la coupure n’a pas eu lieu | P1 | M | L’historique conserve la décision |
| F105 | Coupure des accès vérifiée sans attendre le cron | P0 | M | Une session déjà ouverte est refusée |
| F106 | Révocation urgente distincte de la purge | P0 | M | L’incident ne détruit pas immédiatement les traces |
| F107 | Transmission d’un inventaire des tâches ouvertes | P1 | M | Le responsable confirme la reprise |
| F108 | Message de départ au membre sans révéler les données métier | P1 | S | Les échéances et contacts sont suffisants |
| F109 | Export des préférences personnelles avant la coupure | P2 | M | Le départ ne nécessite pas un export global |
| F110 | Retour d’un ancien membre par nouvelle validation | P2 | L | Les anciens droits ne réapparaissent pas seuls |

## Conserver puis supprimer

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F111 | Deux politiques de conservation documentées et choisies | P0 | M | La durée n’est pas un défaut invisible |
| F112 | Motif obligatoire pour une conservation longue | P0 | S | La justification est lisible dans le dossier |
| F113 | Durées séparées pour compte, demandes et traces | P0 | M | Pas de conservation générale illimitée |
| F114 | Suppression effective du compte et de ses authentificateurs | P0 | L | Les données visées disparaissent de la base |
| F115 | Rapport de purge avec périmètre, date et erreurs | P0 | M | La preuve décrit seulement ce qui est vérifié |
| F116 | Réessai d’une purge interrompue avec verrou temporaire | P0 | L | Une panne ne laisse pas un demi-compte oublié |
| F117 | Restriction des archives aux personnes habilitées | P1 | L | La conservation ne maintient pas les accès courants |
| F118 | Prolongation exceptionnelle avec nouvelle échéance et validation | P2 | M | Aucune prolongation tacite ou sans fin |
| F119 | Traitement des sauvegardes et réapplication après restauration | P1 | L | Les comptes purgés ne reviennent pas actifs |
| F120 | Gel légal ciblé sur les seules données nécessaires | P3 | L | Le gel ne rouvre pas le compte |

## Protection des personnes

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F121 | Mention d’information spécifique au formulaire d’accès | P0 | S | Finalité, durées et contact identifiables |
| F122 | Registre de traitement commun avec Conforme by design | P1 | M | Les documents décrivent le même service |
| F123 | Cartographie des prestataires et lieux de traitement | P1 | M | Aucune région d’hébergement inventée |
| F124 | Séparation des données de compte et des observations de santé | P0 | L | Une demande d’accès ne contient pas de santé |
| F125 | Export personnel limité au bon titulaire | P1 | L | Pas d’extraction d’un autre membre |
| F126 | Rectification des coordonnées sans perte d’historique utile | P1 | M | Le mail de connexion est vérifié avant changement |
| F127 | Demande d’exercice de droits avec suivi et échéance | P2 | L | L’équipe répond sans dossier parallèle |
| F128 | Journal pseudonymisé reconnu comme potentiellement personnel | P0 | S | Aucune promesse d’anonymisation abusive |
| F129 | Suppression des secrets dans journaux et outils d’analyse | P0 | M | Les liens ne deviennent pas de la télémétrie |
| F130 | Revue de nécessité des champs et pièces justificatives | P1 | M | Chaque collecte a une raison explicite |

## Accessibilité du parcours

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F131 | Parcours complet au clavier sans glisser-déposer imposé | P0 | L | Toute action peut être effectuée sans souris |
| F132 | Liens d’évitement et titres de page spécifiques | P0 | S | Le formulaire se rejoint rapidement |
| F133 | Labels visibles, champs nécessaires et erreurs reliées | P0 | M | Le lecteur comprend le champ en erreur |
| F134 | Focus contrasté, ordonné et jamais caché par une barre fixe | P0 | M | La position reste visible sur mobile |
| F135 | Statut porté par texte, icône et couleur | P0 | S | La couleur peut être désactivée |
| F136 | Reflow à 320 px et zoom sans perte d’action | P0 | M | Pas de défilement horizontal du formulaire |
| F137 | Contrastes mesurés pour les deux thèmes | P0 | M | Rapport par paire de couleurs |
| F138 | Animations décoratives réduites selon la préférence système | P0 | S | Le scénario demeure compréhensible sans mouvement |
| F139 | Authentification sans puzzle obligatoire ni collage bloqué | P0 | M | Le gestionnaire remplit le formulaire |
| F140 | Essais humains lecteur d’écran publiés avec limites | P0 | L | Pas de conformité annoncée sans preuve |

## Contexte international

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F141 | Dates enregistrées en UTC, affichées avec fuseau explicite | P1 | M | La même échéance reste la même dans deux pays |
| F142 | Langue de notification par personne, pas seulement par page | P1 | M | Le manager reçoit son récapitulatif lisible |
| F143 | Gabarits français et anglais relus par une personne | P1 | M | Pas de traduction automatique non vérifiée |
| F144 | Espagnol pour une antenne partenaire à Madrid | P2 | M | Le même dossier fonctionne en trois langues |
| F145 | Rappels à une heure locale confortable | P2 | L | Le calendrier gère le changement d’heure |
| F146 | Jours ouvrés et jours fériés configurés par équipe | P2 | L | Une échéance ouvrée reste explicable |
| F147 | Noms, accents et apostrophes acceptés sans translittération | P0 | S | L’identité reste correctement affichée |
| F148 | Mise en page RTL testée si une version arabe est proposée | P2 | L | Ordre des champs et focus cohérents |
| F149 | Affichage du fuseau du responsable dans les transmissions | P2 | S | La disponibilité n’est pas supposée commune |
| F150 | Invitation ICS avec identifiant stable et mise à jour | P2 | M | Un changement ne crée pas deux rendez-vous |

## Identité visuelle Écume

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F151 | Fond de couleur bleu océan sans image imposée | P0 | M | Le formulaire charge sans média externe |
| F152 | Écume turquoise pour l’action principale et focus | P0 | S | La hiérarchie reste cohérente avec le site |
| F153 | Carte claire de formulaire dans un environnement sombre | P1 | M | Le contraste de lecture reste élevé |
| F154 | Vagues CSS lentes et entièrement décoratives | P2 | M | Aucune information ne dépend de l’animation |
| F155 | Accueil de rôle avec phrase concrète sur la mission | P1 | S | Le membre sait pourquoi il est là |
| F156 | État vide utile avec prochaine action | P1 | S | Une file vide ne ressemble pas à une erreur |
| F157 | Microcopie humaine pour les erreurs de connexion | P0 | S | Pas de détails techniques ni de fuite de compte |
| F158 | Transitions d’étape courtes et annulées en mouvement réduit | P1 | M | Pas d’attente décorative obligatoire |
| F159 | Vue mobile dédiée aux décisions et échéances | P1 | M | La carte reste utilisable à une main |
| F160 | Aperçu imprimable de la transmission sans secrets | P2 | M | Le papier ne contient aucun lien d’activation |

## Fiabilité technique

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F161 | Machine à états partagée par routes, tests et démonstration | P0 | L | Les règles ne sont pas copiées dans trois écrans |
| F162 | Comparaison atomique de l’état et de la version | P0 | M | Une vieille action reçoit un conflit explicite |
| F163 | Version d’authentification invalidant les anciennes sessions | P0 | M | Un ancien mot de passe ne crée pas une nouvelle session |
| F164 | Ordonnanceur authentifié et contrôle de retard | P0 | M | Un appel public ne déclenche aucune purge |
| F165 | Traitement par lots bornés et reprise après erreur | P0 | L | Un gros volume ne bloque pas tout le service |
| F166 | Séparation d’une décision et de ses effets externes | P1 | L | La décision reste traçable si le mail échoue |
| F167 | Outbox chiffrée pour réessayer aussi les invitations | P1 | L | Le secret n’est pas stocké en clair |
| F168 | Contraintes d’unicité des comptes et des clés | P0 | M | Un doublon n’attribue pas deux identités |
| F169 | Limites de taille des formulaires et attestations | P0 | S | Une entrée énorme est refusée avant traitement |
| F170 | Supervision sans données sensibles ni secrets dans les métriques | P1 | M | Les erreurs sont observables sans espionner |

## Vérifier et mesurer

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F171 | Tests de chaque transition permise et interdite | P0 | M | Aucun saut vers Actif sans invitation |
| F172 | Test de consommation simultanée d’une invitation | P0 | M | Un seul gagnant dans deux requêtes |
| F173 | Test d’une session déjà ouverte après coupure | P0 | M | Le refus ne dépend pas d’une reconnexion |
| F174 | Test de changement de rôle sans rechargement du navigateur | P1 | M | Les permissions sont relues sur le serveur |
| F175 | Test de panne mail puis réessai sans doublon | P1 | L | Le statut final correspond à l’envoi réel |
| F176 | Tests de charge des compteurs de tentatives | P1 | M | La concurrence ne perd pas les incréments |
| F177 | Test de restauration d’une sauvegarde après purge | P2 | L | La liste de suppressions est réappliquée |
| F178 | Audit automatique axe complété par les essais clavier | P1 | M | Les limites de l’outil sont indiquées |
| F179 | Délai de décision et retards mesurés au niveau de l’équipe | P2 | M | Pas de classement nominatif de productivité |
| F180 | Tests des fuseaux et du changement d’heure | P1 | M | Les rappels gardent l’instant attendu |

## Démonstration et rendu

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F181 | Scénario isolé utilisant les vraies fonctions de cycle de vie | P0 | L | La fermeture retire réellement le compte fictif |
| F182 | Avancer jusqu’au prochain événement plutôt qu’attendre 30 jours | P0 | M | Rappel puis purge montrés immédiatement |
| F183 | Personnages membre, administration et responsable identifiables | P0 | S | Les différents points de vue sont visibles |
| F184 | Courriers simulés lisibles avec destinataire explicite | P0 | M | Le jury voit le récapitulatif de chacun |
| F185 | Remise à zéro limitée aux données fictives du scénario | P0 | M | Aucun compte réel touché |
| F186 | Vidéo de deux minutes avec sous-titres | P0 | M | Le chemin complet tient en 120 secondes |
| F187 | Deux comptes de jury dédiés sans données de santé réelles | P1 | M | Chaque rôle peut être essayé en sécurité |
| F188 | Fiche des choix dans le rendu principal | P0 | S | Le texte correspond au produit livré |
| F189 | Checklist de preuve reliée à chacun des six attendus | P0 | S | Un attendu renvoie à une scène vérifiable |
| F190 | Version de démo stable et procédure de secours enregistrée | P1 | M | Un réseau lent ne détruit pas la présentation |

## Évolutions et intégrations

| ID | Idée et bénéfice | Priorité | Effort | Résultat observable |
| --- | --- | :---: | :---: | --- |
| F191 | Connexion fédérée OIDC avec l’organisation partenaire | P3 | XL | La fédération n’accorde pas seule les permissions |
| F192 | Provisionnement SCIM avec suspension propagée | P3 | XL | Une sortie de l’annuaire ferme l’accès |
| F193 | Connexion à un inventaire matériel existant | P3 | L | Le kit reçu propose une reprise sans valider seul |
| F194 | Webhooks signés avec rejeu contrôlé | P3 | L | Un événement externe n’est traité qu’une fois |
| F195 | Outil MCP de lecture des dossiers en retard | P3 | M | Une IA ne reçoit que les champs autorisés |
| F196 | Proposition de relance par IA confirmée par une personne | P3 | L | Aucun envoi ni décision autonome |
| F197 | Synthèse explicable des prérequis manquants, sans LLM | P2 | M | La règle à l’origine du blocage est lisible |
| F198 | Lien à GreenSkill : arrêt du polling et envois regroupés | P2 | M | La consommation réseau se mesure |
| F199 | Lien à Data Detective : motifs et provenance de décision | P2 | M | Le journal distingue fait, choix et hypothèse |
| F200 | Retour d’usage anonyme pour simplifier les étapes difficiles | P3 | L | L’amélioration ne trace pas les individus |

## Choisir sans disperser le travail

Conserver les six attendus, puis traiter les risques qui peuvent invalider une démonstration : auto-validation, secret réutilisable, accès encore actif après départ, absence de purge, réseau et accessibilité. Ajouter ensuite une seule différence forte à la fois. Une idée n’est « faite » qu’après sa preuve observable et sa vérification.

Ne pas ajouter de surveillance biométrique centralisée, de classement des bénévoles, de copie de messagerie privée, d’approbation par IA ou de conservation illimitée pour enrichir artificiellement la liste.
