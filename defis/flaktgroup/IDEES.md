# Toutes les idées — défi FläktGroup

**Priorité** : P0 = indispensable pour couvrir l’énoncé · P1 = ce qui peut faire gagner · P2 = bonus si le temps le permet.
**Effort** : S = moins d’1 h · M = 1 à 2 h · L = plus de 2 h.

## A. Arrivée

| Idée | Prio | Effort |
| --- | :---: | :---: |
| Demande publique « Rejoindre l’Espace Surfrider » avec code de suivi | P0 | M |
| Demande faite par un référent pour quelqu’un de son antenne | P0 | S |
| Décision en un seul panneau : accepter, refuser (motif), mettre en attente, mettre en pause | P0 | M |
| Pause avec motif obligatoire et date de reprise, reprise automatique à la date | P0 | S |
| Quatre yeux : le décideur n’est jamais le demandeur | P0 | S |
| « En attente » (question au demandeur) distinct de « En pause » (prérequis externe) | P1 | S |
| Prérequis cochables : charte de confidentialité, kit de prélèvement ; un prérequis manquant propose la pause | P1 | M |
| Demande de matériel liée au dossier (l’équivalent de la demande d’investissement) : le dossier reprend quand le kit est reçu | P1 | M |
| Modèles d’accès (« Analyste antenne », « Référent ») qui préremplissent rôle, durée et prise en main | P2 | S |
| Accès temporaire : date de fin saisie à l’arrivée, le départ est planifié tout de suite | P1 | S |
| Détection des doublons (e-mail déjà actif ou déjà demandé) avec message neutre | P1 | S |
| Écran de relecture avant envoi de la demande | P0 | S |
| Brouillon de demande gardé dans le navigateur | P2 | S |

## B. Suivi en temps réel

| Idée | Prio | Effort |
| --- | :---: | :---: |
| Page de suivi avec frise verticale : envoyée, en cours, en pause, validée | P0 | M |
| Actualisation toutes les 5 s quand l’onglet est visible | P0 | S |
| Annonce du changement par `aria-live`, une seule fois par changement | P0 | S |
| « La balle est chez… avant… » sur chaque étape | P1 | S |
| Date prévue de la prochaine étape (« réponse attendue avant jeudi 9h ») | P1 | S |
| Historique public du dossier (sans données personnelles des autres acteurs) | P1 | S |
| QR code du lien de suivi pour l’ouvrir sur son téléphone | P2 | S |
| Flux SSE avec change streams MongoDB (Atlas) au lieu du polling | P2 | L |
| Notification du navigateur quand le statut change (avec permission explicite) | P2 | M |

## C. Activation et prise en main

| Idée | Prio | Effort |
| --- | :---: | :---: |
| Lien d’activation à usage unique, 72 h, jamais de mot de passe envoyé | P0 | M |
| Récapitulatif à trois destinataires : nouveau membre, référent, demandeur | P0 | M |
| Contenu du récapitulatif : identifiant, rôle et ce qu’il permet, date, prochaines étapes, contact | P0 | S |
| Liste de prise en main de 5 tâches cochées automatiquement quand l’action est faite | P0 | M |
| Récapitulatif imprimable (feuille de style d’impression) | P1 | S |
| Fichier `.ics` pour la date d’arrivée et l’échéance d’activation | P1 | S |
| Lien régénérable par l’admin si le délai de 72 h est passé | P1 | S |
| Le référent voit l’avancement de la prise en main de son nouveau membre | P1 | S |
| Choix de la langue et du fuseau à l’activation | P1 | S |

## D. Départ et RGPD

| Idée | Prio | Effort |
| --- | :---: | :---: |
| Départ planifié avec date de coupure | P0 | M |
| Conservation standard (30 j) ou longue (90 j, motif obligatoire) en boutons radio | P0 | S |
| Rappels J−7 et J−1 à l’admin et au référent | P0 | M |
| Suppression par défaut à l’échéance, même sans réponse | P0 | S |
| Aperçu de la chronologie avant de confirmer le départ | P1 | S |
| Accusé de lecture des rappels, escalade aux autres admins si personne n’a lu à J−1 | P1 | M |
| Prolongation unique, motivée, journalisée | P1 | S |
| Renvoi des notifications du partant vers le référent pendant la conservation | P1 | M |
| Certificat de suppression (ce qui est supprimé, ce qui est gardé, pourquoi, empreinte) | P1 | M |
| Révocation d’urgence « Couper l’accès maintenant » qui suit ensuite le chemin normal | P1 | S |
| Export de ses propres données avant de partir (droit d’accès et portabilité) | P2 | M |
| Journal d’audit pseudonymisé après suppression (« Ancien membre #4F2A ») | P1 | S |
| Demandes refusées ou abandonnées supprimées après 30 jours | P1 | S |
| Fiche du registre des traitements partagée avec le défi Conforme by design | P1 | S |

## E. Personne n’est oublié

| Idée | Prio | Effort |
| --- | :---: | :---: |
| Invariant testé : tout dossier ouvert a un responsable et une échéance | P0 | S |
| Page « À faire » de chaque connecté, triée par échéance | P0 | M |
| Relance à mi-échéance, escalade en cas de dépassement | P1 | M |
| Bandeau du tableau de bord : en attente, en pause, départs dans 7 jours, rappels sans réponse | P1 | S |
| Badge de compteur dans la barre latérale (« Dossiers 3 ») | P1 | S |
| Suppléant : quand un référent est absent, ses actions passent à un autre | P2 | M |
| Revue des accès tous les 90 jours : le référent confirme que chaque membre en a toujours besoin | P2 | M |
| Comptes dormants (aucune connexion depuis 60 jours) : départ suggéré | P2 | S |
| Résumé hebdomadaire à chaque référent : arrivées, départs, actions en retard | P2 | M |

## F. International

| Idée | Prio | Effort |
| --- | :---: | :---: |
| Langue et fuseau par personne | P1 | S |
| Rappels envoyés à 9h heure locale du destinataire | P1 | M |
| Courriers en français, anglais, espagnol | P1 | M |
| Toutes les dates affichées avec le fuseau (« 9h, heure de Madrid ») | P1 | S |
| Échéances qui ne tombent pas un week-end (jours ouvrés) | P2 | S |

## G. Accessibilité

| Idée | Prio | Effort |
| --- | :---: | :---: |
| Lien d’évitement « Aller au contenu » (absent aujourd’hui) | P0 | S |
| Statut = libellé + icône + couleur, jamais la couleur seule | P0 | S |
| Frise en `<ol>` avec `aria-current="step"` | P0 | S |
| Focus déplacé sur le résultat après chaque action, rendu au bouton après un dialogue | P0 | S |
| Récapitulatif d’erreurs en haut des formulaires, liens vers les champs | P0 | S |
| `autocomplete` sur nom et e-mail | P0 | S |
| Contrastes 4,5:1 et 3:1 vérifiés en clair et en sombre | P0 | S |
| Pas de glisser-déposer obligatoire, pas de visite guidée en bulles | P0 | S |
| Le focus jamais caché sous la barre d’onglets mobile (2.4.11) | P0 | S |
| Tests axe-core automatiques avec Playwright | P1 | M |
| Tableau de tests clavier et VoiceOver rempli et publié | P1 | S |
| Déclaration d’accessibilité (`/accessibilite`) | P1 | S |
| E-mails accessibles : texte brut + HTML sémantique, `lang` | P1 | S |
| Préférences : taille du texte, contraste renforcé | P2 | M |
| Raccourcis clavier documentés (touche `?`), avec modificateur | P2 | M |

## H. Sécurité

| Idée | Prio | Effort |
| --- | :---: | :---: |
| Codes et jetons de 128 bits, empreinte seule en base | P0 | S |
| Connexion refusée pour tout compte non actif | P0 | S |
| Toutes les transitions passent par une fonction pure testée | P0 | M |
| Limite de débit et champ piège sur le formulaire public | P1 | S |
| Référent limité à son antenne | P1 | S |
| Journal chaîné (chaque événement contient l’empreinte du précédent) : toute modification se voit | P2 | M |

## I. Pilotage

| Idée | Prio | Effort |
| --- | :---: | :---: |
| Délai moyen de traitement d’une demande, par étape | P2 | M |
| Où ça bloque : temps passé en pause, motifs de pause les plus fréquents | P2 | M |
| Export CSV des dossiers (sans données personnelles) | P2 | S |

## J. Démo et présentation

| Idée | Prio | Effort |
| --- | :---: | :---: |
| Horloge de démonstration (+1 j, +7 j, prochain événement, remise à zéro) | P0 | M |
| Page « Courriers envoyés » qui montre ce qui serait parti | P0 | S |
| Seed : un dossier à chaque étape, deux pays, trois langues | P0 | S |
| Scénario de démo de 3 minutes au clavier, répété avant le rendu | P0 | S |
| Courte vidéo de la démo avec VoiceOver | P1 | M |
| Bascule rapide entre les personnages de démo (demandeur, admin, référent) | P1 | M |

## K. Liens avec les autres défis

| Idée | Prio | Effort |
| --- | :---: | :---: |
| Conforme by design : mêmes durées de conservation dans la politique de confidentialité, fiche de registre commune | P1 | S |
| Data Detective : même composant de journal de décision avec motif | P2 | S |
| IA qu’à demander : tool MCP « dossiers en retard » et « relancer le responsable » (avec confirmation) | P2 | M |

## L. À éviter

- Un tableau kanban à glisser-déposer comme seule façon de changer un statut.
- Un statut affiché seulement par sa couleur.
- Un mot de passe envoyé par e-mail ou choisi par l’administrateur.
- Un toast comme seul retour d’une action : il disparaît avant d’être lu.
- Une annonce `aria-live` à chaque rafraîchissement du polling.
- Une suppression immédiate et définitive sans échéance (le bouton « Retirer » actuel).
- Une démo qui dépend d’un cron réel ou d’un vrai e-mail.
- Une validation des surfeurs : ils restent pseudonymes et libres.
- Un gadget d’IA qui résume le dossier : il n’apporte rien au parcours et ajoute un risque.
