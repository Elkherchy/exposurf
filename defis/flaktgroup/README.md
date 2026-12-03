# Cycle de vie d’un compte — FläktGroup

Défi apporté par le hub EPSI Lille · Thème : ergonomie et accessibilité · Fiche du défi : lien à ajouter.

## Ce qui est demandé

Gérer le cycle de vie complet d’un compte utilisateur dans l’application du sujet national, de la demande d’accès jusqu’à la fermeture. Ce n’est pas un formulaire d’inscription mais un parcours à plusieurs acteurs, où chaque étape est visible et où personne n’est oublié.

Chez FläktGroup, les RH demandent le compte, l’IT vérifie le matériel (sinon une demande d’investissement met le dossier en pause), le manager reçoit un récapitulatif. Au départ, la boîte mail est suivie pendant une durée définie et l’IT comme le manager sont relancés avant la fermeture. Avec des managers dans d’autres pays, une étape est vite oubliée.

## Éléments attendus

1. **Arrivée en plusieurs étapes** : demande validée par un autre rôle, décision simple (accepté, refusé, en attente), mise en pause possible.
2. **Suivi en temps réel** : le demandeur voit à tout moment où en est sa demande (envoyée, en cours, en pause, validée).
3. **Récapitulatif à l’activation** : résumé envoyé aux personnes concernées (identifiant, accès, prochaines étapes), puis prise en main guidée.
4. **Départ maîtrisé** : fermeture programmée avec une échéance, choix de la durée de conservation (standard ou longue), rappel avant la fermeture définitive, logique RGPD.
5. **Parcours accessible** : clavier, lecteur d’écran, contrastes suffisants.
6. **Quelques lignes expliquant les choix de conception.**

## Jugement

Critères non détaillés. Thème ergonomie et accessibilité : la démo doit pouvoir se faire entièrement au clavier et avec VoiceOver.

## Ce qu’ExpoSurf livrera

Le cycle de vie des comptes de l’**Espace Surfrider** (personnel et bénévoles, administrateurs, analystes, référents d’antenne). Les surfeurs restent pseudonymes, sans e-mail ni validation.

- Demande d’accès publique (`/rejoindre`) ou faite par un référent, avec un code de suivi.
- Page de suivi en direct, file des demandes pour les administrateurs, décision accepter, refuser, mettre en attente ou en pause.
- Compte créé par lien d’activation à usage unique, récapitulatif aux trois personnes concernées, liste de prise en main.
- Départ planifié : accès coupé à la date prévue, conservation standard (30 jours) ou longue (90 jours, motif obligatoire), rappels à J−7 et J−1, suppression puis certificat.
- Tableau « À faire » par personne, relances et escalade : chaque étape a toujours un responsable et une échéance.
- Horloge de démonstration pour montrer les rappels et la fermeture en quelques secondes.

## Dans ce dossier

| Fichier | Contenu |
| --- | --- |
| [`ETUDE.md`](ETUDE.md) | Étude complète : acteurs, états, données, API, écrans, accessibilité, RGPD, plan de la nuit, démo |
| [`IDEES.md`](IDEES.md) | Toutes les idées, classées par priorité et par effort |
| [`CHOIX-DE-CONCEPTION.md`](CHOIX-DE-CONCEPTION.md) | Texte à rendre au jury (brouillon à ajuster en fin de nuit) |

## Points de départ dans ExpoSurf

Comptes du personnel en base (`src/lib/staff.ts`), rôles administrateur et analyste, sessions en base fermables, page Équipe (`/surfrider/equipe`). À remplacer : l’ajout direct avec mot de passe saisi par l’administrateur et la suppression immédiate d’un membre.
