import { z } from "zod";

/* ------------------------------------------------------------------ */
/* Référentiels : la fiche papier Surfrider + les ajouts Écume       */
/* ------------------------------------------------------------------ */

export const QUALITIES = ["Excellent", "Bon", "Suffisant", "Insuffisant", "Non classé"] as const;
export type Quality = (typeof QUALITIES)[number];

export const ACTIVITIES = [
  { id: "surf", label: "Surf" },
  { id: "longboard", label: "Longboard" },
  { id: "bodyboard", label: "Bodyboard" },
  { id: "kitesurf", label: "Kitesurf" },
  { id: "paddle", label: "Paddle" },
  { id: "nage", label: "Nage" },
] as const;

export const CROWD_BUCKETS = ["0", "1-5", "6-20", "20+"] as const;

export const CROWD_FIELDS = [
  { id: "swimmers", label: "Baigneurs" },
  { id: "riders", label: "Pratiquants nautiques" },
  { id: "fishingBoats", label: "Bateaux de pêche" },
  { id: "leisureBoats", label: "Bateaux de loisir" },
  { id: "sailBoats", label: "Bateaux à voile" },
] as const;

export const PRODUCTS = [
  { id: "sunscreen", label: "Crème solaire" },
  { id: "perfume", label: "Parfum ou déodorant" },
  { id: "moisturizer", label: "Crème hydratante" },
  { id: "makeup", label: "Maquillage" },
  { id: "fuel", label: "Essence" },
  { id: "cigarette", label: "Cigarette" },
  { id: "pesticides", label: "Engrais ou pesticides" },
  { id: "paint", label: "Peintures" },
  { id: "other", label: "Autre" },
] as const;

export const POLLUTIONS = [
  { id: "plastic", label: "Déchets" },
  { id: "foam", label: "Mousse suspecte" },
  { id: "smell", label: "Odeur" },
  { id: "murky", label: "Eau trouble ou colorée" },
  { id: "oil", label: "Hydrocarbures" },
  { id: "algae", label: "Algues" },
  { id: "outfall", label: "Rejet en mer actif" },
  { id: "dead_animals", label: "Animaux morts" },
  { id: "jellyfish", label: "Méduses" },
  { id: "floating_object", label: "Objet flottant insolite (cuvette…)" },
] as const;

export const SWALLOWED = [
  { id: "none", label: "Non" },
  { id: "little", label: "Un peu" },
  { id: "lot", label: "Beaucoup" },
] as const;

export const SYMPTOMS = [
  { id: "ear", label: "Otite, douleur d’oreille" },
  { id: "gastro", label: "Gastro-entérite" },
  { id: "skin", label: "Irritation de la peau" },
  { id: "eyes", label: "Yeux irrités" },
  { id: "throat", label: "Gorge, nez, sinus" },
  { id: "other", label: "Autre" },
] as const;

const ids = <T extends readonly { id: string }[]>(list: T) =>
  list.map((item) => item.id) as [T[number]["id"], ...T[number]["id"][]];

export const labelOf = (list: readonly { id: string; label: string }[], id: string) =>
  list.find((item) => item.id === id)?.label ?? id;

/* ------------------------------------------------------------------ */
/* Documents MongoDB                                                    */
/* ------------------------------------------------------------------ */

export interface SpotDoc {
  _id: string; // slug lisible : "anglet-la-barre"
  name: string;
  city: string;
  region: string;
  lat: number;
  lon: number;
  qsb: { quality: Quality | null; site: string; source: string };
  /** Webcam publique du spot ou de la plage voisine (data/webcams.json), quand une source existe. */
  webcam?: { url: string; label: string; source: string } | null;
}

export interface UserDoc {
  _id: string; // uuid, stocké dans un cookie httpOnly
  pseudo: string;
  activity: string;
  consentResearch: boolean;
  consentHealth: boolean;
  consentAt: Date;
  createdAt: Date;
  demo?: boolean;
}

export interface ConditionsSnapshot {
  waveHeight: number | null;
  wavePeriod: number | null;
  seaTemperature: number | null;
  windSpeed: number | null;
  rain72h: number | null;
  uv: number | null;
}

export interface SymptomEntry {
  day: 1 | 2 | 3;
  types: string[]; // vide = « rien à signaler », compte pour les dénominateurs
  sawDoctor: boolean;
  at: Date;
}

export interface SessionDoc {
  _id: string;
  userId: string;
  spotId: string;
  activity: string;
  startedAt: Date;
  endedAt: Date;
  durationMin: number;
  crowd: Record<(typeof CROWD_FIELDS)[number]["id"], (typeof CROWD_BUCKETS)[number]>;
  products: string[];
  pollutions: string[];
  swallowed: (typeof SWALLOWED)[number]["id"];
  comment?: string;
  conditions: ConditionsSnapshot;
  risk: { score: number; level: RiskLevelId };
  exposure: number;
  symptoms: SymptomEntry[];
  tracking?: { source: "manual" | "watch_demo"; paddleSeconds: number; ridingSeconds: number; waves: number };
  createdAt: Date;
  demo?: boolean;
}

export interface ReportDoc {
  _id: string;
  spotId: string;
  userId: string | null;
  types: string[];
  comment?: string;
  createdAt: Date;
  demo?: boolean;
}

export type RiskLevelId = "low" | "moderate" | "high";

/* ------------------------------------------------------------------ */
/* Validation des entrées API                                           */
/* ------------------------------------------------------------------ */

const crowdBucket = z.enum(CROWD_BUCKETS);

export const profileInput = z.object({
  pseudo: z.string().trim().min(2, "Au moins 2 caractères").max(30),
  activity: z.enum(ids(ACTIVITIES)),
  consentResearch: z.literal(true, { error: "Le partage avec Surfrider est nécessaire" }),
  consentHealth: z.boolean(),
});

export const profilePatch = z.object({
  consentHealth: z.boolean().optional(),
  activity: z.enum(ids(ACTIVITIES)).optional(),
});

export const sessionInput = z
  .object({
    clientId: z.string().uuid(), // idempotence : la file hors ligne peut renvoyer deux fois
    spotId: z.string().min(1),
    activity: z.enum(ids(ACTIVITIES)),
    startedAt: z.coerce.date(),
    endedAt: z.coerce.date(),
    crowd: z.object({
      swimmers: crowdBucket,
      riders: crowdBucket,
      fishingBoats: crowdBucket,
      leisureBoats: crowdBucket,
      sailBoats: crowdBucket,
    }),
    products: z.array(z.enum(ids(PRODUCTS))).max(PRODUCTS.length),
    pollutions: z.array(z.enum(ids(POLLUTIONS))).max(POLLUTIONS.length),
    swallowed: z.enum(ids(SWALLOWED)),
    comment: z.string().trim().max(500).optional(),
    tracking: z.object({
      source: z.enum(["manual", "watch_demo"]),
      paddleSeconds: z.number().int().min(0).max(43200),
      ridingSeconds: z.number().int().min(0).max(43200),
      waves: z.number().int().min(0).max(1000),
    }).optional(),
  })
  .refine((s) => s.endedAt > s.startedAt, {
    message: "La fin doit suivre le début",
    path: ["endedAt"],
  })
  .refine((s) => s.endedAt.getTime() - s.startedAt.getTime() <= 12 * 3600_000, {
    message: "Une session dure au plus 12 h",
    path: ["endedAt"],
  })
  .refine((s) => s.endedAt.getTime() <= Date.now() + 5 * 60_000, {
    message: "La session ne peut pas être dans le futur",
    path: ["endedAt"],
  });

export const symptomsInput = z.object({
  day: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  types: z.array(z.enum(ids(SYMPTOMS))).max(SYMPTOMS.length),
  sawDoctor: z.boolean(),
});

export const reportInput = z.object({
  spotId: z.string().min(1),
  types: z.array(z.enum(ids(POLLUTIONS))).min(1, "Choisissez au moins un type").max(POLLUTIONS.length),
  comment: z.string().trim().max(500).optional(),
});

export type SessionInput = z.infer<typeof sessionInput>;
