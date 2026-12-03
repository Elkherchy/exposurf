import type { NextRequest } from "next/server";
import { json } from "@/lib/api";

const response = { "200": { description: "Données réelles de l’application" }, "401": { description: "Authentification requise" }, "422": { description: "Entrée invalide" } };
const profile = [{ profileCookie: [] }];
const staff = [{ staffCookie: [] }];
const id = { name: "id", in: "path", required: true, schema: { type: "string" } };
const body = (name: string) => ({ required: true, content: { "application/json": { schema: { $ref: `#/components/schemas/${name}` } } } });

export async function GET(request: NextRequest) {
  return json({
    openapi: "3.1.0",
    info: { title: "Écume API", version: "1.0.0", description: "Spots et prévisions Open-Meteo, sessions et statistiques MongoDB Atlas, suivi santé et notifications Web Push. Les routes privées utilisent les cookies httpOnly de l’application." },
    servers: [{ url: process.env.SITE_URL || request.nextUrl.origin }],
    paths: {
      "/api/health": { get: { summary: "Disponibilité du web et d’Atlas", responses: response } },
      "/api/catalogue": { get: { summary: "Activités, produits, pollutions et référentiels de saisie", responses: response } },
      "/api/spots": { get: { summary: "Spots, prévisions, webcams et alertes communautaires", responses: response } },
      "/api/conditions": { get: { summary: "Conditions détaillées d’un spot", parameters: [{ name: "spot", in: "query", required: true, schema: { type: "string" } }], responses: response } },
      "/api/spots/{id}/guardians": { get: { summary: "Classement anonyme calculé à partir des contributions réelles", parameters: [id], responses: response } },
      "/api/reports": { get: { summary: "Signalements réels sans identifiant de contributeur", responses: response }, post: { summary: "Enregistrer une observation", requestBody: body("Report"), responses: { "201": { description: "Signalement enregistré" }, ...response } } },
      "/api/me": { post: { summary: "Créer un profil pseudonyme", requestBody: body("Profile"), responses: response }, patch: { summary: "Modifier l’activité ou le consentement santé", security: profile, responses: response }, delete: { summary: "Supprimer le profil et toutes ses données, y compris abonnements et rappels", security: profile, responses: response } },
      "/api/me/overview": { get: { summary: "Statistiques personnelles, objectifs et suivi dû", security: profile, responses: response } },
      "/api/me/export": { get: { summary: "Portabilité des données du profil", security: profile, responses: response } },
      "/api/sessions": { get: { summary: "Historique personnel", security: profile, responses: response }, post: { summary: "Enregistrer la fiche et planifier les suivis ; idempotent sur clientId", security: profile, requestBody: body("Session"), responses: { "201": { description: "Session créée" }, ...response } } },
      "/api/sessions/{id}/symptoms": { post: { summary: "Répondre au suivi 24 h ou 48 h et annuler le rappel correspondant", parameters: [id], security: profile, requestBody: body("Symptoms"), responses: response } },
      "/api/session-drafts": { get: { summary: "Sessions terminées dont la fiche reste à remplir", security: profile, responses: response }, post: { summary: "Sauvegarder la sortie et planifier les échéances 15 min, 24 h, 48 h", security: profile, requestBody: body("FinishedDraft"), responses: { "201": { description: "Horaires et échéances sauvegardés" }, ...response } }, delete: { summary: "Abandonner une fiche en attente et annuler ses rappels", security: profile, responses: response } },
      "/api/push": { get: { summary: "Configuration publique VAPID, état du worker et abonnement de cet appareil", security: profile, responses: response }, post: { summary: "Abonner cet appareil aux notifications", security: profile, requestBody: body("PushSubscription"), responses: response }, delete: { summary: "Désabonner cet appareil (id SHA-256 de son endpoint)", security: profile, responses: response } },
      "/api/push/reminders": { get: { summary: "Échéances personnelles persistées dans Atlas", security: profile, responses: response } },
      "/api/push/dispatch": { post: { summary: "Traiter les échéances dues ; réservé au planificateur", security: [{ schedulerBearer: [] }], responses: response } },
      "/api/stats": { get: { summary: "Tableau de bord Surfrider, dont carte hivernale et comparaison santé", security: staff, parameters: [{ name: "months", in: "query", schema: { type: "integer", enum: [6, 12] } }, { name: "demo", in: "query", schema: { type: "integer", enum: [0, 1] } }], responses: response } },
      "/api/export": { get: { summary: "Exporter les sessions anonymisées ou le rapport de plaidoyer", security: staff, parameters: [{ name: "format", in: "query", schema: { type: "string", enum: ["csv", "json", "pdf"] } }, ...["from", "to", "spot", "season", "symptoms", "demo"].map((name) => ({ name, in: "query", schema: { type: "string" } }))], responses: response } },
    },
    components: {
      securitySchemes: { profileCookie: { type: "apiKey", in: "cookie", name: "es_uid" }, staffCookie: { type: "apiKey", in: "cookie", name: "es_staff" }, schedulerBearer: { type: "http", scheme: "bearer" } },
      schemas: {
        Profile: { type: "object", required: ["pseudo", "activity", "consentResearch", "consentHealth"], properties: { pseudo: { type: "string", minLength: 2, maxLength: 30 }, activity: { type: "string" }, consentResearch: { const: true }, consentHealth: { type: "boolean" } } },
        FinishedDraft: { type: "object", required: ["clientId", "spotId", "startedAt", "endedAt"], properties: { clientId: { type: "string", format: "uuid" }, spotId: { type: "string" }, startedAt: { type: "string", format: "date-time" }, endedAt: { type: "string", format: "date-time" }, simulated: { type: "boolean", default: false } } },
        PushSubscription: { type: "object", required: ["endpoint", "keys"], properties: { endpoint: { type: "string", format: "uri", description: "Endpoint HTTPS fourni par PushManager, appartenant à un service navigateur reconnu" }, expirationTime: { type: ["number", "null"] }, keys: { type: "object", required: ["p256dh", "auth"], properties: { p256dh: { type: "string" }, auth: { type: "string" } } } } },
        Session: { allOf: [{ $ref: "#/components/schemas/FinishedDraft" }, { type: "object", required: ["activity", "crowd", "products", "pollutions", "swallowed"], properties: { activity: { type: "string" }, crowd: { type: "object", required: ["swimmers", "riders", "fishingBoats", "leisureBoats", "sailBoats"], additionalProperties: { type: "string", enum: ["0", "1-5", "6-20", "20+"] } }, products: { type: "array", items: { type: "string" } }, pollutions: { type: "array", items: { type: "string" } }, swallowed: { type: "string", enum: ["none", "little", "lot"] }, comment: { type: "string", maxLength: 500 } } }] },
        Symptoms: { type: "object", required: ["day", "types", "sawDoctor"], properties: { day: { type: "integer", enum: [1, 2, 3], description: "1 = 24 h, 2 = 48 h ; 3 conservé pour les anciennes fiches" }, types: { type: "array", items: { type: "string" } }, sawDoctor: { type: "boolean" } } },
        Report: { type: "object", required: ["spotId", "types"], properties: { spotId: { type: "string" }, types: { type: "array", minItems: 1, items: { type: "string" } }, comment: { type: "string", maxLength: 500 } } },
      },
    },
  }, { headers: { "Cache-Control": "no-store" } });
}
