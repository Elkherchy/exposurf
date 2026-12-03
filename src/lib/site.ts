/**
 * Éditeur et hébergeur, repris dans les mentions légales et la politique de confidentialité.
 * Renseignés par variables d'environnement pour la version en ligne (voir .env.example).
 */
export const SITE = {
  name: "ExpoSurf",
  publisher: process.env.SITE_PUBLISHER || "L’équipe ExpoSurf, participante à la Nuit de l’Info 2026",
  contact: process.env.SITE_CONTACT_EMAIL || "",
  host: process.env.SITE_HOST || "",
  database: process.env.SITE_DATABASE_HOST || "",
  url: process.env.SITE_URL || "",
};
