# Sources primaires et portée

Consultées le **3 décembre 2026**. L’énoncé intégral a également été fourni par l’utilisateur. Les seuils et options propres à Écume sont des décisions de conception, pas des exigences supplémentaires du concours.

| Source | Ce qu’elle éclaire |
| --- | --- |
| [Défi officiel FläktGroup](https://www.nuitdelinfo.com/defis/01a22cb7-8fff-70d1-80b1-32f1b9d8f2d3) | Les six attendus, l’exemple RH/IT/manager et le contexte international ; aucun barème détaillé publié. |
| [CNIL — Fixer les durées](https://www.cnil.fr/fr/cnil-direct/question/dois-je-fixer-une-duree-de-conservation-des-donnees-dans-mon-fichier) | Choisir une durée selon la finalité quand aucun texte ne l’impose. |
| [CNIL — Cycle de conservation](https://www.cnil.fr/fr/passer-laction/les-durees-de-conservation-des-donnees) | Distinguer base active, éventuelles archives restreintes et suppression. |
| [CNIL — Messagerie et départ](https://www.cnil.fr/fr/lacces-la-messagerie-dun-salarie-en-son-absence) | Transparence, respect des correspondances privées et fermeture organisée. |
| [CNIL — Anonymisation](https://www.cnil.fr/fr/technologies/lanonymisation-de-donnees-personnelles) | Un journal pseudonymisé peut encore permettre une identification. |
| [RGPD — EUR-Lex](https://eur-lex.europa.eu/eli/reg/2016/679/oj/fra) | Articles 5/6/9, information et droits, protection par défaut, sous-traitants, registre, sécurité et analyse d’impact selon le contexte. |
| [W3C — WCAG 2.2](https://www.w3.org/WAI/WCAG22/quickref/) | Objectif d’accessibilité, à évaluer par un audit complet. |
| [W3C — Messages de statut](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) | Annonces sans prise de focus systématique. |
| [W3C — Authentification accessible](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html) | Collage, gestionnaires de mots de passe et assistance cognitive. |
| [OWASP — Secrets temporaires](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) | Principes transposés aux invitations : aléatoire, expiration, usage unique, réponses neutres et limitation des abus. |
| [OWASP — Autorisation](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) | Moindre privilège, refus par défaut, contrôle à chaque requête. |
| [OWASP — Stockage des mots de passe](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) | Hachage salé et paramètres de coût ; choix scrypt d’Écume documenté dans l’architecture. |
| [SimpleWebAuthn serveur](https://simplewebauthn.dev/docs/packages/server/) | API d’enregistrement et de vérification utilisée par l’implémentation ; la version installée fait foi pour les types. |
| [SimpleWebAuthn navigateur](https://simplewebauthn.dev/docs/packages/browser/) | Intégration avec l’authentificateur du navigateur. |
| [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) | Contexte des authentificateurs et de la résistance au phishing ; aucun niveau d’assurance NIST revendiqué. |
| [MongoDB — Atomicité](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/) | Écritures sur un document et comparaison de version ; une opération multi-documents n’est pas atomique par défaut. |
| [MongoDB — TTL](https://www.mongodb.com/docs/manual/core/index-ttl/) | Nettoyage pouvant être retardé, distinct de l’autorisation d’accès. |
| [Resend — Envoi d’e-mail](https://resend.com/docs/api-reference/emails/send-email) | Interface d’envoi facultative. Un envoi accepté par l’API ne prouve pas la réception par le destinataire. |

## Sources locales

Lire [staff.ts](../../src/lib/staff.ts), [staff-lifecycle.ts](../../src/lib/staff-lifecycle.ts), [auth-policy.ts](../../src/lib/auth-policy.ts), [auth-guard.ts](../../src/lib/auth-guard.ts), [auth-mail.ts](../../src/lib/auth-mail.ts), les [routes WebAuthn](../../src/app/api/surfrider/passkeys/[action]/route.ts) et la [configuration d’exemple](../../.env.example).

Les guides Next.js fournis dans `node_modules/next/dist/docs/` ont été consultés pour les lectures de session, Suspense et Route Handlers de cette version. Aucun contenu de données personnelles ni secret d’environnement n’est requis pour lire ce dossier.
