# Choix de conception — cycle de vie d’un compte

*Brouillon à ajuster en fin de nuit selon ce qui est réellement livré.*

**Où.** Le cycle de vie s’applique aux comptes de l’Espace Surfrider, qui donnent accès à des données de santé. Les surfeurs restent pseudonymes, sans e-mail ni validation : leur imposer un parcours d’approbation contredirait la minimisation des données.

**Un dossier, pas un formulaire.** Chaque arrivée et chaque départ est un dossier où chaque étape a toujours un responsable nommé et une échéance. Cette règle est vérifiée par des tests. C’est notre réponse à « une étape est vite oubliée » : quand une échéance passe, l’application relance, puis prévient les autres administrateurs. Chacun voit sur sa page « À faire » ce qui attend son action.

**Des mots simples.** Le demandeur voit quatre statuts : envoyée, en cours, en pause, validée. Il voit aussi qui doit agir et avant quand. « En attente » (on attend une réponse du demandeur) et « En pause » (on attend un kit ou une charte signée, avec une date de reprise) sont séparés, pour que personne ne se demande à qui c’est le tour.

**Contexte international.** Chaque personne a sa langue et son fuseau horaire. Les rappels partent à 9h heure locale et les dates s’affichent avec leur fuseau.

**Sécurité à l’arrivée.** Aucun mot de passe ne circule : le compte s’active par un lien à usage unique valable 72 h. La personne qui valide ne peut pas être celle qui a demandé.

**RGPD au départ.** L’accès est coupé à la date prévue. La conservation est standard (30 jours) ou longue (90 jours, motif obligatoire). Des rappels partent à J−7 et J−1. À l’échéance, la suppression se fait par défaut, même si personne n’a répondu, et un certificat en garde la preuve.

**Accessibilité.** Nous sommes partis de composants React Aria (HeroUI) et visons WCAG 2.2 AA. Tout le parcours se fait au clavier. Un statut est toujours un libellé, une icône et une couleur, jamais une couleur seule. Les changements sont annoncés au lecteur d’écran une seule fois. Le focus est déplacé après chaque action. Il n’y a ni glisser-déposer, ni visite guidée en bulles, ni limite de temps pendant la saisie. Nous avons testé au clavier, avec VoiceOver et avec axe-core ; la déclaration d’accessibilité donne les résultats et les limites connues.

**Démonstration.** Une horloge de démonstration avance le temps pour montrer en quelques secondes les rappels et la fermeture, qui prennent normalement un mois. Les courriers sont visibles dans l’application tels qu’ils seraient envoyés.
