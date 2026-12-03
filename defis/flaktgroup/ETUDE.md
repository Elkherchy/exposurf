# Étude — cycle de vie d’un compte dans ExpoSurf

Défi FläktGroup · Nuit de l’Info 2026 · rédigée le 3 décembre à 19h30, rendu le 4 décembre à 8h01.

## 1. Le problème en une phrase

Un compte passe entre plusieurs mains (qui le demande, qui le valide, qui fournit le matériel, qui encadre la personne) et **personne ne voit l’ensemble** : une étape oubliée bloque une arrivée, un départ oublié laisse un accès ouvert ou des données conservées trop longtemps.

La réponse n’est donc pas un formulaire, c’est un **dossier partagé** : chaque étape a un responsable nommé, une échéance et une trace, et l’application relance d’elle-même.

## 2. Où le défi s’insère dans ExpoSurf

ExpoSurf a deux types d’identité (voir `src/lib/auth.ts`) :

| Identité | Aujourd’hui | Cycle de vie FläktGroup ? |
| --- | --- | --- |
| Surfeur | Pseudonyme, uuid dans un cookie, ni e-mail ni nom | **Non.** Ajouter une validation à une app grand public ferait fuir les surfeurs et contredirait la minimisation des données. |
| Personnel Surfrider | Compte en base, rôles admin et analyste, ajouté directement par un admin, supprimé immédiatement | **Oui.** Ces comptes accèdent à des données de santé : c’est exactement là qu’on veut une validation, un suivi et un départ maîtrisé. |

Correspondance entre le contexte FläktGroup et ExpoSurf :

| FläktGroup | ExpoSurf (Surfrider) |
| --- | --- |
| RH qui demande la création du compte | Coordination des bénévoles, ou la personne elle-même via « Rejoindre l’Espace Surfrider » |
| IT qui valide et vérifie le matériel | Administrateur : valide, vérifie les prérequis (charte de confidentialité signée, kit de prélèvement d’eau disponible) |
| Demande d’investissement, dossier en pause | Kit de prélèvement à commander ou charte non signée : dossier **en pause** avec motif et date de reprise |
| Manager dans un autre pays | Référent d’antenne locale (France, Espagne, Portugal…), avec sa langue et son fuseau horaire |
| Boîte mail suivie après le départ | Notifications et dossiers du partant renvoyés au référent pendant la durée de conservation |
| Relance de l’IT et du manager avant fermeture | Rappels J−7 et J−1 à l’administrateur et au référent, avec accusé de lecture |

## 3. Acteurs

| Acteur | Qui | Ce qu’il fait | Ce qu’il reçoit |
| --- | --- | --- | --- |
| **Demandeur** | La personne elle-même (sans compte) ou un référent / coordinateur (connecté) | Remplit la demande, répond si on lui demande une information | Code de suivi, chaque changement de statut, le récapitulatif |
| **Administrateur** | Rôle `admin` existant | Décide (accepter, refuser, mettre en attente, mettre en pause), vérifie les prérequis, planifie les départs | La file des demandes, les relances, les rappels de fermeture |
| **Référent d’antenne** | Nouveau rôle `referent` (le « manager ») | Encadre la personne, peut demander une arrivée ou un départ | Le récapitulatif d’activation, les rappels de départ, les notifications renvoyées du partant |
| **Nouveau membre** | Futur `analyste` ou `referent` | Active son compte, suit la prise en main | Le récapitulatif, le lien d’activation, la liste de prise en main |
| **Planificateur** | Le système | Envoie les relances, coupe l’accès à la date, supprime à l’échéance | — |

Règle des **quatre yeux** : la personne qui décide ne peut pas être celle qui a demandé (vérifié côté serveur).

## 4. Arrivée

### Étapes du dossier

| # | Étape | Responsable | Échéance | Si elle n’est pas faite |
| --- | --- | --- | --- | --- |
| 1 | Demande envoyée | Demandeur | — | — |
| 2 | Décision | Administrateur | 48 h | Relance à 48 h, escalade aux autres admins à 96 h |
| 3 | Prérequis (charte, kit) | Administrateur | 48 h | Sinon **pause** obligatoire avec motif et date de reprise |
| 4 | Compte créé, lien d’activation envoyé | Automatique | Immédiat | — |
| 5 | Récapitulatif envoyé | Automatique | Immédiat | — |
| 6 | Compte activé (mot de passe choisi, charte acceptée) | Nouveau membre | 72 h (durée du lien) | Relance à 48 h ; lien régénérable par l’admin |
| 7 | Prise en main terminée | Nouveau membre | 7 jours | Rappel doux, visible par le référent |

### États

```mermaid
stateDiagram-v2
    state "Envoyée" as envoyee
    state "En cours" as en_cours
    state "En attente (information demandée)" as en_attente
    state "En pause (prérequis manquant)" as en_pause
    state "Validée (compte créé)" as validee
    state "Activée" as activee
    state "Refusée" as refusee
    state "Annulée" as annulee

    [*] --> envoyee
    envoyee --> en_cours : un admin ouvre le dossier
    en_cours --> en_attente : question au demandeur
    en_attente --> en_cours : le demandeur répond
    en_cours --> en_pause : kit ou charte manquant
    en_pause --> en_cours : reprise (manuelle ou à la date prévue)
    en_cours --> validee : accepter
    en_cours --> refusee : refuser (motif obligatoire)
    validee --> activee : premier accès
    envoyee --> annulee : le demandeur annule
    en_attente --> annulee : sans réponse 30 jours
    refusee --> [*]
    annulee --> [*]
    activee --> [*]
```

Ce que voit le demandeur : **Envoyée → En cours → En pause → Validée**, les quatre mots de l’énoncé. « En attente » et « En pause » sont distincts parce que la balle n’est pas dans le même camp : en attente, c’est au demandeur d’agir ; en pause, à personne, jusqu’à une date annoncée.

**Invariant** testé : tout dossier non terminé a exactement **un responsable** et **une échéance**. C’est la traduction technique de « n’oublie personne ».

### Décision

Un seul panneau, trois boutons, pas plus :

- **Accepter** : crée le compte en statut `invite`, envoie le lien d’activation et le récapitulatif.
- **Mettre en attente / en pause** : motif obligatoire (liste + texte libre), date de reprise pour la pause.
- **Refuser** : motif obligatoire, montré au demandeur ; confirmation avant envoi.

## 5. Activation et prise en main

- **Pas de mot de passe envoyé par e-mail** ni saisi par l’administrateur (c’est le cas aujourd’hui dans `createStaff`). Le compte est créé sans mot de passe, avec un **lien à usage unique** valable 72 h (seule l’empreinte SHA-256 du jeton est stockée, comme pour les sessions).
- **Récapitulatif** envoyé au nouveau membre, au référent et au demandeur : identifiant, rôle et ce qu’il permet (« consulter et exporter les sessions anonymisées de l’antenne »), date d’arrivée, lien d’activation (au nouveau membre seulement), prochaines étapes, contact. Imprimable, avec un fichier `.ics` pour la date d’arrivée.
- **Prise en main** : une liste de 5 tâches, chacune menant à la vraie page, cochée automatiquement quand l’action est faite :
  1. Choisir son mot de passe et accepter la charte (fait à l’activation)
  2. Découvrir le tableau de bord
  3. Ouvrir la fiche d’un spot de son antenne
  4. Faire un premier export anonymisé
  5. Régler sa langue, son fuseau et ses notifications

Pas de visite guidée en bulles superposées : elles cachent le contenu, piègent le focus et se lisent mal au lecteur d’écran.

## 6. Départ

### Paramètres

- **Date de départ** (coupure de l’accès), choisie par un admin ou demandée par le référent. Un départ peut être prévu **dès l’arrivée** pour un accès temporaire (bénévole saisonnier, stagiaire).
- **Durée de conservation** après la coupure :
  - **Standard : 30 jours** (passation, récupération d’un export) ;
  - **Longue : 90 jours**, motif obligatoire (litige, audit, passation longue).
- **Destinataire des éléments** : le référent, par défaut.
- **Aperçu de la chronologie** avant confirmation : « 15 janvier : accès coupé · 7 février : rappel · 13 février : dernier rappel · 14 février : suppression ».

### États

```mermaid
stateDiagram-v2
    state "Planifié" as planifie
    state "Accès coupé, conservation" as conservation
    state "Rappels envoyés (J−7, J−1)" as rappels
    state "Fermé, données supprimées" as ferme
    state "Annulé" as annule

    [*] --> planifie
    planifie --> annule : départ annulé avant la date
    planifie --> conservation : date atteinte (sessions fermées, connexion refusée)
    conservation --> rappels : J−7 avant la fin de conservation
    rappels --> conservation : prolongation unique, motif obligatoire
    rappels --> ferme : échéance atteinte
    ferme --> [*]
    annule --> [*]
```

### À la date de départ

Statut `suspendu`, toutes les sessions fermées (`sessions.deleteMany` existe déjà), connexion refusée avec un message clair, notifications du partant renvoyées au référent.

### À l’échéance

Suppression du nom, de l’e-mail et du mot de passe ; le journal d’audit garde un pseudonyme (« Ancien membre #4F2A »). Un **certificat de suppression** est produit (date, ce qui a été supprimé, ce qui est gardé et pourquoi, empreinte) et envoyé à l’admin et au référent.

**Par défaut, la suppression a lieu** à l’échéance, même si personne n’a accusé réception des rappels : la limitation de la conservation passe avant l’oubli. Sans accusé de réception à J−1, les autres administrateurs sont prévenus.

### Révocation d’urgence

Le bouton « Retirer » actuel devient **Couper l’accès maintenant** : même effet que la date de départ, mais immédiat. Le dossier suit ensuite le chemin normal (conservation, rappels, suppression). Plus aucune suppression sans échéance.

## 7. « Personne n’est oublié »

1. **Un responsable et une échéance par étape**, visibles sur le dossier (« La balle est chez : Iñaki, référent de l’antenne de Saint-Sébastien, avant le 5 décembre 9h, heure de Madrid »).
2. **Page « À faire »** pour chaque connecté : tout ce qui attend son action, trié par échéance, avec le retard en clair.
3. **Relances** automatiques à mi-échéance, **escalade** aux autres admins en cas de dépassement.
4. **Accusé de lecture** sur les rappels de fermeture (bouton « J’ai vu », journalisé).
5. **Fuseau et langue** de chaque destinataire : les rappels partent à 9h heure locale, en français, anglais ou espagnol.
6. **Bandeau sur le tableau de bord** : demandes en attente, dossiers en pause, départs dans les 7 jours, rappels sans réponse.
7. **Journal** de chaque dossier : qui a fait quoi, quand, avec quel motif.

## 8. Notifications

| Événement | Demandeur | Admins | Référent | Nouveau membre |
| --- | :---: | :---: | :---: | :---: |
| Demande envoyée | ✓ (code de suivi) | ✓ | ✓ | |
| Mise en attente | ✓ (question) | | | |
| Mise en pause / reprise | ✓ | | ✓ | |
| Acceptée | ✓ | | ✓ (récapitulatif) | ✓ (récapitulatif + lien) |
| Refusée | ✓ (motif) | | ✓ | |
| Compte activé | ✓ | | ✓ | |
| Échéance dépassée | | ✓ (escalade) | | |
| Départ planifié | | ✓ | ✓ | ✓ |
| Accès coupé | | ✓ | ✓ | |
| Rappel J−7, J−1 | | ✓ (accusé) | ✓ (accusé) | |
| Fermé, certificat | | ✓ | ✓ | |

Deux canaux : **dans l’application** (cloche + page Notifications) et **e-mail**. Sans serveur SMTP pendant la nuit, les e-mails sont enregistrés en base et visibles dans une page « Courriers envoyés » (le jury voit exactement ce qui serait parti). Si une clé d’envoi est configurée, ils partent vraiment.

## 9. Temps réel

- La page de suivi interroge `GET /api/acces/suivi/:code` toutes les 5 secondes, seulement quand l’onglet est visible (`document.visibilityState`).
- Une seule zone `aria-live="polite"` annonce **le changement**, pas chaque rafraîchissement : « Votre demande est passée à : En pause. Motif : kit de prélèvement à commander. Reprise prévue le 10 décembre. »
- Option plus tard : flux SSE (`text/event-stream`) alimenté par les change streams MongoDB, disponibles sur Atlas (pas sur un MongoDB local sans jeu de réplicas). Le polling suffit pour la démo et marche partout.

## 10. Données (MongoDB)

```ts
// staff : champs ajoutés
status: "invite" | "actif" | "suspendu" | "ferme";
role: "admin" | "analyste" | "referent";
antenne?: string;
managerId?: string;              // référent
locale: "fr" | "en" | "es";
timeZone: string;                // ex. "Europe/Madrid"
activation?: { tokenDigest: string; expiresAt: Date };
onboarding: { step: string; doneAt: Date }[];
passwordHash?: string;           // absent tant que le compte n'est pas activé

// lifecycle : un document par dossier (arrivée ou départ)
interface LifecycleDoc {
  _id: string;
  kind: "arrivee" | "depart";
  status: string;                // voir les machines à états
  trackingDigest?: string;       // empreinte du code de suivi (arrivée)
  person: { name: string; email: string; locale: string; timeZone: string };
  role: "analyste" | "referent";
  antenne: string;
  managerId: string;
  requestedBy: string | "self";
  owner: { role: string; staffId?: string };   // la balle est chez…
  dueAt: Date;                                  // …avant…
  pause?: { reason: string; resumeAt: Date };
  decision?: { outcome: "acceptee" | "refusee"; by: string; at: Date; reason?: string };
  staffId?: string;              // compte créé
  // départ
  leaveAt?: Date;
  retention?: "standard" | "longue";
  retentionReason?: string;
  purgeAt?: Date;
  extendedOnce?: boolean;
  reminders?: { kind: "J-7" | "J-1"; to: string; sentAt?: Date; ackAt?: Date }[];
  events: { at: Date; actor: string; type: string; from?: string; to?: string; note?: string }[];
  createdAt: Date;
  updatedAt: Date;
}

// notifications : in-app et e-mails (envoyés ou simulés)
interface NotificationDoc {
  _id: string;
  to: { staffId?: string; email?: string; locale: string; timeZone: string };
  channel: "app" | "email";
  template: string;
  subject: string;
  body: string;                  // texte brut, la version HTML est générée
  link?: string;
  dossierId?: string;
  sendAt: Date;                  // permet d'envoyer à 9h heure locale
  sentAt?: Date;
  readAt?: Date;
  ackRequired?: boolean;
  ackAt?: Date;
}
```

Index : `lifecycle { status, dueAt }`, `lifecycle { trackingDigest }` unique creux, `notifications { "to.staffId", readAt }`, `notifications { sendAt, sentAt }`.

Toute la logique de transition vit dans une **fonction pure** `transition(dossier, action, acteur, maintenant)` dans `src/lib/lifecycle.ts`, testée avec Vitest comme `risk.ts` : elle renvoie le nouvel état, le nouveau responsable, la nouvelle échéance, l’événement à ajouter et les notifications à créer. Les routes d’API ne font qu’appeler cette fonction et enregistrer le résultat.

## 11. API

| Méthode | Route | Rôle |
| --- | --- | --- |
| POST | `/api/acces/demandes` | Créer une demande (public ou connecté) → code de suivi |
| GET | `/api/acces/suivi/:code` | Statut, étape, responsable, échéance, historique public |
| POST | `/api/acces/suivi/:code/reponse` | Répondre à une demande d’information |
| DELETE | `/api/acces/suivi/:code` | Annuler sa demande |
| GET | `/api/surfrider/dossiers?kind=&status=` | File des dossiers (admins, référents pour leur antenne) |
| GET | `/api/surfrider/dossiers/:id` | Détail et journal |
| POST | `/api/surfrider/dossiers/:id/decision` | Accepter, refuser, mettre en attente, mettre en pause, reprendre |
| POST | `/api/acces/activation` | Jeton + mot de passe + charte → compte actif |
| POST | `/api/surfrider/equipe/:id/depart` | Planifier un départ (date, conservation, motif) |
| DELETE | `/api/surfrider/equipe/:id/depart` | Annuler un départ planifié |
| POST | `/api/surfrider/equipe/:id/couper` | Révocation immédiate |
| POST | `/api/surfrider/dossiers/:id/prolonger` | Prolongation unique de la conservation |
| GET | `/api/surfrider/a-faire` | Ce qui attend le compte connecté |
| GET · POST | `/api/surfrider/notifications` | Lister, marquer lu, accuser réception |
| GET | `/api/cron/echeances` | Planificateur (clé `CRON_SECRET`) |
| POST | `/api/surfrider/demo/horloge` | Avancer l’horloge de démonstration (admins, mode démo) |

## 12. Planificateur et horloge de démonstration

`processDue(maintenant)` traite tout ce qui est échu : relances, escalades, reprises de pause, coupures d’accès, rappels, suppressions, envoi des notifications dont `sendAt` est passé. Elle est **idempotente** (on peut l’appeler dix fois de suite sans double envoi) et appelée :

1. par une tâche planifiée Vercel (cron) ;
2. à l’ouverture de chaque page de l’Espace Surfrider, au plus une fois par minute ;
3. par le bouton de l’horloge de démonstration.

**Horloge de démonstration** : toute la logique lit l’heure via `now()` dans `src/lib/clock.ts`, qui ajoute un décalage enregistré en base quand le mode démo est actif. Un bouton « Avancer de 1 jour / 7 jours / jusqu’au prochain événement » permet au jury de voir le rappel J−7 puis la suppression en trente secondes, au lieu d’attendre un mois. Le décalage est affiché en permanence dans un bandeau (« Horloge de démonstration : +23 jours ») et se remet à zéro d’un clic.

## 13. Écrans

| Page | Pour qui | Contenu |
| --- | --- | --- |
| `/rejoindre` | Public | Demande d’accès : nom, e-mail, antenne, rôle souhaité, date d’arrivée, langue ; mention d’information RGPD ; écran de relecture avant envoi |
| `/suivi/[code]` | Demandeur | Frise verticale des étapes, statut en clair, « la balle est chez… avant… », motif de pause, historique ; actualisation en direct |
| `/surfrider/dossiers` | Admins, référents | Onglets par statut avec compteurs, retards en premier, recherche, filtres antenne et type |
| `/surfrider/dossiers/[id]` | Admins, référents | Fiche, étapes et responsables, panneau de décision, journal |
| `/surfrider/activation/[token]` | Nouveau membre | Mot de passe, charte, choix langue et fuseau |
| `/surfrider/bienvenue` | Nouveau membre | Récapitulatif et liste de prise en main |
| `/surfrider/a-faire` | Tout connecté | Mes actions, par échéance |
| `/surfrider/equipe` | Admins | Colonne statut, « Planifier le départ », « Couper l’accès maintenant » |
| `/surfrider/equipe/[id]/depart` | Admins, référents | Date, durée de conservation (boutons radio), aperçu de la chronologie |
| `/surfrider/notifications` | Tout connecté | Notifications, accusés de réception |
| `/surfrider/courriers` | Admins | Courriers envoyés ou simulés, lisibles tels quels |
| `/accessibilite` | Public | Déclaration d’accessibilité |

Mise en page : composants existants (`Card`, `Badge`, `PageTitle`, `PanelTitle`, tableaux avec `th scope`), barre latérale de l’Espace Surfrider avec une section « Accès » (Dossiers, À faire, Notifications). Un statut est toujours **un libellé + une icône + une couleur**, jamais une couleur seule.

## 14. Accessibilité (WCAG 2.2 AA, RGAA 4.1)

HeroUI v3 repose sur React Aria : boutons, onglets, dialogues, boutons radio et champs gèrent déjà le clavier et les rôles ARIA. Il reste à faire :

### À ajouter dans l’existant

- **Lien d’évitement** « Aller au contenu » : absent aujourd’hui des deux mises en page.
- **Zone `aria-live`** commune pour les annonces de statut : elle n’existe aujourd’hui que dans la fiche de session et le chronomètre.
- Vérifier que la barre d’onglets fixe en bas sur mobile **ne masque pas l’élément qui a le focus** (critère 2.4.11, nouveau en WCAG 2.2) : `scroll-padding-bottom` sur `html`.

### Règles du parcours

- Frise des étapes : `<ol>` avec `aria-current="step"`, et un texte « Étape 3 sur 6 : en pause » lisible par tous.
- Après chaque action, le focus va sur le message de résultat ou le titre de la page suivante ; un dialogue rend le focus au bouton qui l’a ouvert.
- Formulaires : libellés visibles, champs obligatoires indiqués en texte, `autocomplete="name"` et `"email"` (1.3.5), récapitulatif d’erreurs en haut avec des liens vers les champs, `aria-describedby` et `aria-invalid` sur le champ fautif.
- Actions importantes (refuser, couper l’accès, prolonger) : confirmation et récapitulatif avant validation (3.3.4).
- Aucune limite de temps pendant la saisie ; brouillon gardé dans le navigateur.
- Pas de glisser-déposer obligatoire (2.5.7) : pas de tableau kanban, ou alors avec un bouton « Déplacer vers… ».
- Cibles d’au moins 24 × 24 px (2.5.8).
- Dates : `<time datetime="…">` avec la date absolue et relative (« dans 3 jours, le 6 décembre à 9h, heure de Paris »).
- Notifications en toast : jamais seules (elles disparaissent avant d’être lues), toujours doublées d’un message dans la page.
- Contrastes : 4,5:1 pour le texte, 3:1 pour les bordures de champs, les icônes de statut et l’anneau de focus, dans les thèmes clair **et** sombre ; vérifier en particulier les badges de statut.
- Mouvements réduits : `prefers-reduced-motion` est déjà géré dans `globals.css`, l’appliquer à la frise.
- Réaffichage à 320 px de large et zoom à 200 % sans perte de contenu.
- E-mails : texte brut + HTML sémantique, attribut `lang` de la langue du destinataire.
- Si des raccourcis clavier sont ajoutés : avec modificateur, ou désactivables (2.1.4).

### Tests

1. Parcours complet **au clavier seul** (demande → décision → activation → départ), noté dans un tableau.
2. **VoiceOver + Safari** (macOS, Cmd + F5) sur les mêmes écrans ; NVDA + Firefox si un PC Windows est disponible.
3. **axe-core** automatique : `@axe-core/playwright` sur chaque page du parcours, zéro violation sérieuse.
4. Lighthouse accessibilité ≥ 95 sur chaque page.
5. Contrastes calculés pour chaque couleur de statut.
6. Déclaration d’accessibilité publiée avec les résultats et les limites connues.

## 15. RGPD

- **Finalité** : gérer les accès du personnel et des bénévoles à l’Espace Surfrider. **Base légale** : intérêt légitime de l’association (sécurité des accès à des données de santé).
- **Minimisation** : nom, e-mail, antenne, rôle, date d’arrivée, langue, fuseau. Rien d’autre (pas de téléphone, pas de date de naissance).
- **Information** : mention sous le formulaire de demande (qui traite, pourquoi, combien de temps, droits) et rappel de ce qui sera gardé au moment du départ.
- **Durées** : demande refusée ou annulée supprimée après 30 jours ; compte supprimé à la fin de la conservation choisie ; journal d’audit pseudonymisé gardé 1 an pour la sécurité. Durées à faire valider par le délégué à la protection des données.
- **Protection par défaut** : la suppression se fait toute seule à l’échéance ; la garder plus longtemps demande un motif et n’est possible qu’une fois.
- **Droits** : export de ses propres données avant le départ (accès et portabilité), rectification depuis son compte, effacement par le départ.
- **Preuve** : certificat de suppression et journal.
- **Registre des traitements** : une fiche « Gestion des accès à l’Espace Surfrider », à ajouter au registre du défi Conforme by design.
- **Hébergement** : base Atlas dans une région de l’Union européenne, fonctions Vercel en Europe.

## 16. Sécurité

- Code de suivi et lien d’activation : 128 bits aléatoires, seule l’empreinte en base, lien à usage unique et limité à 72 h.
- La page de suivi n’affiche que le prénom, le statut et l’historique, pas l’e-mail.
- Formulaire public : limite de débit par IP, champ piège anti-robot, même réponse si l’e-mail a déjà une demande en cours.
- Connexion refusée pour tout statut autre que `actif` (à ajouter dans `verifyCredentials`).
- Quatre yeux : décideur ≠ demandeur ; un référent ne voit que son antenne.
- Chaque transition passe par `transition()` : impossible de passer d’« Envoyée » à « Fermée » par une requête forgée.

## 17. Changements dans le code existant

| Fichier | Changement |
| --- | --- |
| `src/lib/staff.ts` | Ajouter `status`, `referent`, `antenne`, `managerId`, `locale`, `timeZone`, `activation`, `onboarding` ; `createStaff` sans mot de passe ; `verifyCredentials` refuse les comptes non actifs ; `deleteStaff` remplacé par `suspendStaff` + `purgeStaff` |
| `src/lib/staff-input.ts` | Schémas zod des demandes, décisions, départs |
| `src/lib/lifecycle.ts` (nouveau) | Machines à états pures + `lifecycle.test.ts` |
| `src/lib/clock.ts` (nouveau) | `now()` avec décalage de démonstration |
| `src/lib/notify.ts` (nouveau) | Gabarits FR/EN/ES, envoi in-app et e-mail |
| `src/app/surfrider/_components/DashNav.tsx` | Section « Accès » |
| `src/app/surfrider/(espace)/equipe/page.tsx` | Colonne statut, planifier le départ, couper l’accès |
| `src/app/surfrider/_components/AccountForms.tsx` | Remplacer l’ajout avec mot de passe par « Inviter » : crée une demande dont l’admin est le demandeur, qu’un autre admin valide (quatre yeux). S’il n’y a qu’un admin, il peut valider lui-même, et le journal le signale comme exception |
| Mises en page | Lien d’évitement, zone `aria-live` |
| `scripts/seed.ts` | Dossiers de démonstration à chaque étape |
| `README.md` | Routes et pages nouvelles |

## 18. Plan de la nuit

| Heure | Bloc | Résultat vérifiable |
| --- | --- | --- |
| 19h45 – 20h45 | Machines à états pures + tests | `npm test` vert, invariant « un responsable » couvert |
| 20h45 – 22h30 | Demande publique, code de suivi, page de suivi en direct, notifications in-app | Une demande créée et suivie |
| 22h30 – 0h30 | File des dossiers, fiche, décision, pause et reprise, page « À faire » | Statut qui change en direct sur la page de suivi |
| 0h30 – 2h00 | Lien d’activation, récapitulatif, prise en main | Un compte activé de bout en bout |
| 2h00 – 4h00 | Départ, conservation, coupure, rappels, suppression, certificat, planificateur, horloge de démo | Départ complet en 30 s avec l’horloge |
| 4h00 – 5h30 | Passe accessibilité : lien d’évitement, focus, `aria-live`, axe, VoiceOver ; e-mails FR/EN/ES | Tableau de tests rempli |
| 5h30 – 7h00 | Seed de démo, déploiement, captures, texte des choix de conception | URL en ligne |
| 7h00 – 8h01 | Marge et rendu | — |

Si le temps manque, couper dans cet ordre : SSE, langue espagnole, export de ses données, statistiques. Ne jamais couper : la pause, les rappels, l’horloge de démo, la passe clavier et VoiceOver.

## 19. Démonstration (3 minutes, au clavier)

1. **Léa** (personnage fictif) demande un accès analyste pour l’antenne de Biarritz sur `/rejoindre` ; elle reçoit son code et ouvre la page de suivi : « Envoyée ».
2. L’administrateur ouvre la file, le dossier, et le met **en pause** : « Kit de prélèvement à commander, reprise le 10 décembre ». Sur la page de Léa, le statut change tout seul et VoiceOver l’annonce.
3. Il reprend puis **accepte**. La page « Courriers envoyés » montre les trois récapitulatifs, dont celui du référent **Iñaki** en espagnol, programmé à 9h heure de Madrid.
4. Léa active son compte par le lien, choisit son mot de passe et voit sa liste de prise en main.
5. L’admin **planifie le départ** de Léa, conservation standard ; l’aperçu de la chronologie s’affiche.
6. **Horloge de démo** : +7 jours, l’accès est coupé ; jusqu’au rappel J−7, Iñaki et l’admin le reçoivent et accusent réception ; jusqu’à l’échéance, le compte est supprimé et le certificat produit.
7. Tout s’est fait au clavier ; on montre le rapport axe et le tableau de tests VoiceOver.

## 20. Grille d’auto-évaluation

| Attendu | Réponse | Preuve en démo |
| --- | --- | --- |
| Arrivée en plusieurs étapes, validée par un autre rôle | Demandeur → admin, quatre yeux, accepter / refuser / attente / pause | Étapes 1 à 3 |
| Suivi en temps réel | Page de suivi actualisée, annonce `aria-live` | Étape 2 |
| Récapitulatif à l’activation, prise en main | Trois courriers, lien d’activation, liste de 5 tâches | Étapes 3 et 4 |
| Départ avec échéance, conservation standard ou longue, rappel, RGPD | Départ planifié, 30 ou 90 jours, J−7 et J−1, suppression par défaut, certificat | Étapes 5 et 6 |
| Accessible | Clavier, VoiceOver, axe, contrastes, déclaration | Étape 7 |
| Choix de conception | [`CHOIX-DE-CONCEPTION.md`](CHOIX-DE-CONCEPTION.md) | Rendu |

## 21. Risques

| Risque | Parade |
| --- | --- |
| Le jury ne peut pas attendre 30 jours | Horloge de démonstration |
| Pas d’envoi d’e-mail réel pendant la nuit | Courriers enregistrés et lisibles dans l’app |
| Cron Vercel peu fréquent sur l’offre gratuite | `processDue()` aussi déclenché à l’ouverture des pages et par l’horloge |
| Change streams indisponibles en local | Polling 5 s, SSE seulement en bonus |
| Le défi mange le temps du sujet national | Bloc de la nuit fixé, ordre de coupe défini au §18 |
| Contradiction avec la politique de confidentialité du défi Conforme by design | Fiche de registre commune, mêmes durées dans les deux textes |

## 22. Liens avec les autres défis

- **Conforme by design** : la fiche « Gestion des accès » rejoint le registre des traitements ; les durées de conservation doivent être les mêmes dans la politique de confidentialité.
- **Data Detective** : même logique de décision tracée avec motif ; le composant de journal peut servir aux deux.
- **IA qu’à demander** : un tool MCP « dossiers en retard » (lecture) et « relancer le responsable » (action avec confirmation).
