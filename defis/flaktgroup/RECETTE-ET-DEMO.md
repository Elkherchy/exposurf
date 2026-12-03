# Recette et démonstration

Date : 3 décembre 2026. Un test décrit n’est pas un test réussi : les preuves ci-dessous précisent ce qui a été exécuté. Les données de démonstration sont fictives.

## Vérifications exécutées pendant le développement

- Tests unitaires du mot de passe, de l’origine, du format des secrets et des gardes métier.
- Tests d’intégration sur MongoDB **local uniquement**, dans des bases nommées `ecume_auth_test_<UUID>` créées par la suite, puis supprimées. Aucune base de l’application n’est utilisée par ces tests.
- Parcours navigateur sur `/surfrider/equipe`, onglet Démonstration : demande → examen → pause → reprise → validation → activation → départ → coupure → J−7 → J−1 → purge. Les récapitulatifs du membre, de l’administration et de la responsable ont été observés.
- Vérification du formulaire à 390 px : largeur du contenu égale à celle de l’écran, champs associés à leurs labels, passage clavier du nom à l’e-mail.
- Captures locales : `/private/tmp/ecume-auth-arrivee.jpg` et `/private/tmp/ecume-equipage-cycle.jpg`.

Dernière vérification : **48 tests unitaires réussis ; 9 tests d’intégration réussis lors du lancement explicite ; typecheck et compilation de production réussis (62 pages générées).** Les neuf tests d’intégration sont volontairement ignorés dans le lancement ordinaire sans option locale. Aucun essai matériel Touch ID, audit VoiceOver complet, contrôle de délivrabilité réelle ou déploiement HTTPS n’est attesté par les éléments ci-dessus.

Commandes reproductibles :

```sh
npm test
npm run typecheck
npm run build
AUTH_TEST_MONGODB_URI=mongodb://127.0.0.1:27017 AUTH_INTEGRATION=1 node node_modules/vitest/vitest.mjs run src/lib/auth.integration.test.ts
```

Le dernier test refuse toute autre adresse de base. L’envoi mail y est désactivé. Ne pas remplacer cette adresse par une base réelle.

## Matrice de recette

A = automatisé dans la suite actuelle ; N = observé dans le navigateur ; R = contrôle restant ou à refaire sur le déploiement final. Une ligne A/N ne constitue pas un audit complet.

| # | Cas | Résultat attendu | Preuve |
| --- | --- | --- | :---: |
| 01 | Demande sans mot de passe | Dossier affecté, état Envoyée | A/N |
| 02 | Adresse déjà connue | Réponse publique neutre | R |
| 03 | Champ rôle forgé | Aucun droit admin attribué | R |
| 04 | Première prise en charge | État En cours distinct | A/N |
| 05 | Refus sans motif | Refus de la mutation | R |
| 06 | Attente d’information | Message et action de réponse | R |
| 07 | Réponse du demandeur | Retour à l’examen possible | R |
| 08 | Pause avec prérequis | État persisté et date | A/N |
| 09 | Pause sans date valide | Erreur explicite | R |
| 10 | Validation en pause | Refus tant que non repris | A |
| 11 | Auto-validation | Réponse 403 | A |
| 12 | Décision par analyste | Réponse 403 | A |
| 13 | Deux décisions simultanées | Une seule décision enregistrée | A |
| 14 | Mauvaise version du dossier | Conflit sans écrasement | A |
| 15 | Suivi avec code inconnu | Aucun dossier révélé | A |
| 16 | Projection publique | Aucun mail ni identifiant interne de responsable | A |
| 17 | Changement de statut | Actualisation sans recharger manuellement | R |
| 18 | Onglet masqué | Pas de polling inutile | R |
| 19 | Coupure réseau du suivi | Dernier état et erreur persistante | R |
| 20 | Invitation valide | Activation du bon compte | A/N |
| 21 | Invitation utilisée deux fois | Un seul succès | A |
| 22 | Invitation renouvelée | Ancien secret refusé | R |
| 23 | Lien expiré ou malformé | Aucun accès | R |
| 24 | GET automatique du lien | Aucune activation | R |
| 25 | Récapitulatif du membre | Identifiant, accès et premiers pas | N |
| 26 | Récapitulatif du responsable | Contenu sans secret de connexion | N |
| 27 | Checklist reprenable | Tâches terminées conservées | R |
| 28 | Mot de passe trop court/courant | Explication, aucun enregistrement | A |
| 29 | Mot de passe historique | Toujours vérifié, migration compatible | A |
| 30 | Origine hostile ou absente | Requête de mutation refusée | A |
| 31 | Production sans origine HTTPS | Auth refusée par configuration | A |
| 32 | Payload trop volumineux/invalide | Erreur 413/422 | A |
| 33 | Passkey avec mauvaise origine/RP ID | Échec cryptographique | R |
| 34 | Défi WebAuthn expiré/rejoué | Aucun login | R |
| 35 | Appareil sans WebAuthn | Secours lisible par mot de passe | R |
| 36 | Changement de mot de passe | Anciennes versions de sessions refusées | A |
| 37 | Inactivité de 31 min | Session refusée même avant nettoyage TTL | A |
| 38 | Fermer ses autres sessions | Session courante conservée | R |
| 39 | Départ futur | Chronologie et responsable visibles | A/N |
| 40 | Date de coupure atteinte sans cron | Session déjà ouverte refusée | A |
| 41 | Rappel J−7 | Notification du responsable et de l’administration | A/N |
| 42 | Rappel J−1 | Dernière échéance visible | A/N |
| 43 | Deux traitements d’échéance | Pas de doublon de transition | A |
| 44 | Purge atteinte | Compte et authentificateurs retirés, rapport limité | A/N |
| 45 | Horloge de démonstration | Auth réelle et base réelle indépendantes | A/N |
| 46 | Navigation clavier complète | Aucun piège, actions et focus visibles | R |
| 47 | VoiceOver ou NVDA sur tout le parcours | Labels, erreurs et changements compréhensibles | R |
| 48 | Zoom et reflow à 320 px | Aucune action perdue | R |
| 49 | Contrastes dans les deux thèmes | Mesures documentées par état | R |
| 50 | Déploiement final, mails et cron | Domaine, envoi et fréquence réellement vérifiés | R |

## Scénario de vidéo : 120 secondes maximum

| Temps | Scène | Ce qu’il faut rendre visible |
| --- | --- | --- |
| 0–10 s | Écume et l’antenne | Le cycle concerne le personnel, sans alourdir le profil des surfeurs |
| 10–25 s | Demande puis examen | Deux acteurs et changement d’état |
| 25–40 s | Pause pour kit manquant puis reprise | Motif, date et absence de validation automatique |
| 40–58 s | Validation et activation | Invitation, puis récapitulatifs du membre et de la responsable |
| 58–72 s | Premiers pas | Checklist et accès au compte ; passkey présentée comme option |
| 72–88 s | Départ programmé | Coupure, conservation et responsable de reprise |
| 88–105 s | Prochains événements | Coupure, J−7 et J−1 dans les boîtes simulées |
| 105–118 s | Purge et rapport | Compte fictif effectivement supprimé, limites du rapport |
| 118–120 s | Lien et choix | URL finale et emplacement du texte de conception |

Sous-titrer la vidéo. Éviter de filmer un secret réel, un mot de passe, des observations de santé ou les variables d’environnement. La démonstration affiche explicitement qu’elle emploie une base isolée.

## Rendu et comptes de jury

Le lien local est utile pour la revue sur cette machine ; il ne remplace pas une URL publique de concours. Après déploiement HTTPS et configuration, préparer deux comptes de jury sur données synthétiques : administration et analyste. Les transmettre par le canal prévu par le concours et révoquer ces accès après l’évaluation. Ne pas publier de véritables identifiants d’administration dans le dépôt.

Le texte [CHOIX-DE-CONCEPTION.md](CHOIX-DE-CONCEPTION.md) peut être repris dans le rendu principal, en gardant les limites et uniquement les fonctions effectivement montrées. Le [GIF capturé de 85 secondes](media/ecume-flaktgroup-demo.gif) est fourni : 13 scènes de la véritable interface, avec légendes. Il montre le moteur sur les données fictives isolées, jusqu’au rapport de purge. Il reste à ajouter l’URL publique après déploiement ; cette fiche n’en invente pas une.
