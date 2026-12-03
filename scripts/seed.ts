/**
 * npm run seed
 *  1. Importe les spots avec leur VRAI classement de qualité (data.gouv.fr, jeu « Qualité des sites de baignade »).
 *  2. Régénère un jeu de données de DÉMONSTRATION (demo: true) pour le tableau de bord Surfrider.
 *     Ces données sont synthétiques : elles servent à la démo, pas à l'analyse.
 *  Les données réelles des surfeurs (demo absent) ne sont jamais touchées.
 */
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { getClient, getDb } from "../src/lib/mongodb";
import { StaffError, createStaff, type StaffRole } from "../src/lib/staff";
import { computeRisk, exposure } from "../src/lib/risk";
import {
  ACTIVITIES,
  CROWD_BUCKETS,
  POLLUTIONS,
  SYMPTOMS,
  type Quality,
  type ReportDoc,
  type SessionDoc,
  type SpotDoc,
  type UserDoc,
} from "../src/lib/domain";

const CSV_PATH = path.join(process.cwd(), "data", "qualite-sites-baignade.csv");
const CSV_SOURCE =
  "data.gouv.fr — Qualité des sites de baignade (QSB), fichier du 2026-07-09, qualité calculée sur 4 ans glissants";

// Spots de surf reconnus, rattachés au site de baignade officiel correspondant.
const CURATED: { id: string; name: string; commune: string; site: string }[] = [
  { id: "biarritz-cote-des-basques", name: "Côte des Basques", commune: "Biarritz", site: "COTE DES BASQUES" },
  { id: "anglet-les-cavaliers", name: "Les Cavaliers", commune: "Anglet", site: "LES CAVALIERS" },
  { id: "anglet-la-barre", name: "La Barre", commune: "Anglet", site: "LA BARRE" },
  { id: "bidart-parlementia", name: "Parlementia", commune: "Bidart", site: "PARLEMENTIA" },
  { id: "ciboure-socoa", name: "Socoa", commune: "Ciboure", site: "SOCOA" },
  { id: "hossegor-la-graviere", name: "La Gravière", commune: "Soorts-Hossegor", site: "LA GRAVIERE" },
  { id: "seignosse-les-estagnots", name: "Les Estagnots", commune: "Seignosse", site: "ESTAGNOTS" },
  { id: "capbreton-la-piste", name: "La Piste", commune: "Capbreton", site: "LA PISTE" },
  { id: "lacanau-centre", name: "Lacanau Océan", commune: "Lacanau", site: "CENTRE" },
  { id: "plomeur-la-torche", name: "La Torche", commune: "Plomeur", site: "TORCHE" },
  { id: "plouzane-le-minou", name: "Le Petit Minou", commune: "Plouzané", site: "MINOU" },
  { id: "erdeven-kerhilio", name: "Kerhilio", commune: "Erdeven", site: "KERHILIO" },
  { id: "siouville", name: "Siouville", commune: "Siouville-Hague", site: "FACE AU POSTE SDIS" },
];

function loadSpots(): SpotDoc[] {
  const [header, ...lines] = readFileSync(CSV_PATH, "utf8").trim().split(/\r?\n/);
  const cols = header.split(";");
  const idx = (name: string) => cols.indexOf(name);
  const rows = lines.map((line) => line.split(";"));

  return CURATED.map((spot) => {
    const row = rows.find(
      (r) =>
        r[idx("libelle_geographique")] === spot.commune &&
        r[idx("nom_site")] === spot.site &&
        r[idx("type_eau_norm")] === "COTIERE",
    );
    if (!row) throw new Error(`Site introuvable dans le CSV : ${spot.commune} / ${spot.site}`);
    const quality = row[idx("qualite")] as Quality;
    return {
      _id: spot.id,
      name: spot.name,
      city: spot.commune,
      region: row[idx("libelle_departement")],
      lat: Number(row[idx("latitude")]),
      lon: Number(row[idx("longitude")]),
      qsb: { quality: quality || null, site: spot.site, source: CSV_SOURCE },
    };
  });
}

/* ---------------- Générateur pseudo-aléatoire reproductible ---------------- */
let state = 20201203;
const rand = () => {
  state |= 0;
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
const chance = (p: number) => rand() < p;
const between = (min: number, max: number) => min + rand() * (max - min);

const PSEUDOS = [
  "lagrandebleue", "maite_surf", "ondine64", "kepa", "lehna", "txomin", "gwen.br", "yann_torche",
  "matelot", "sable_fin", "iban", "nolwenn", "alaia", "goofy_jo", "beñat", "maelys",
  "pierrot_longboard", "rozenn", "ekaitz", "soizic", "nahia", "tibo", "manech", "louna",
  "arrain", "erwan", "loreak", "katell", "unai", "bleuenn", "jon", "amaia", "loig", "eneko", "ines.s", "malo",
];

const SEA_TEMP_BY_MONTH = [12.5, 12, 12.5, 13.5, 15.5, 18, 20.5, 21.5, 20, 17.5, 15, 13.5];
const UV_BY_MONTH = [1, 2, 3, 5, 7, 8, 8, 7, 5, 3, 1.5, 1];

async function main() {
  const db = await getDb();
  const spots = loadSpots();

  const spotsCol = db.collection<SpotDoc>("spots");
  const usersCol = db.collection<UserDoc>("users");
  const sessionsCol = db.collection<SessionDoc>("sessions");
  const reportsCol = db.collection<ReportDoc>("reports");

  // Webcams publiques vérifiées (data/webcams.json) : seulement quand une source existe pour le spot ou sa plage voisine.
  const webcams = JSON.parse(readFileSync(path.join(process.cwd(), "data", "webcams.json"), "utf8")) as {
    spotId: string;
    url: string;
    label: string;
    source: string;
  }[];
  for (const spot of spots) {
    const cam = webcams.find((w) => w.spotId === spot._id);
    await spotsCol.replaceOne({ _id: spot._id }, { ...spot, webcam: cam ? { url: cam.url, label: cam.label, source: cam.source } : null }, { upsert: true });
  }
  console.log(`✔ ${spots.length} spots importés avec leur classement officiel`);
  for (const s of spots) console.log(`   ${s.name.padEnd(18)} ${s.city.padEnd(16)} ${s.qsb.quality}`);

  await Promise.all([
    usersCol.deleteMany({ demo: true }),
    sessionsCol.deleteMany({ demo: true }),
    reportsCol.deleteMany({ demo: true }),
  ]);

  const now = new Date();
  const users: UserDoc[] = PSEUDOS.map((pseudo) => ({
    _id: randomUUID(),
    pseudo,
    activity: chance(0.75) ? "surf" : pick(ACTIVITIES).id,
    consentResearch: true,
    consentHealth: chance(0.8),
    consentAt: now,
    createdAt: new Date(now.getTime() - between(30, 400) * 86400_000),
    demo: true,
  }));
  await usersCol.insertMany(users);

  const sessions: SessionDoc[] = [];
  for (let daysAgo = 365; daysAgo >= 2; daysAgo--) {
    const day = new Date(now.getTime() - daysAgo * 86400_000);
    const month = day.getMonth();
    const summer = month >= 5 && month <= 8;
    const count = Math.round(between(0, summer ? 4.5 : 2.6));
    for (let n = 0; n < count; n++) {
      const user = pick(users);
      const spot = pick(spots);
      const start = new Date(day);
      start.setHours(Math.floor(between(7, 19)), Math.floor(between(0, 60)), 0, 0);
      const durationMin = Math.round(between(45, 170) / 5) * 5;
      const end = new Date(start.getTime() + durationMin * 60_000);

      const rain72h = Math.round(-Math.log(1 - rand()) * (summer ? 2.5 : 7) * 10) / 10;
      const risk = computeRisk({ rain72h, quality: spot.qsb.quality, recentReports: 0 });
      const swallowed = pick(["none", "none", "little", "little", "lot"] as const);
      const heavyRain = rain72h >= 10;

      const symptoms: SessionDoc["symptoms"] = [];
      if (user.consentHealth && chance(0.65)) {
        const p = 0.05 + 0.18 * (risk.score / 100) + (swallowed === "lot" ? 0.06 : 0);
        const sick = chance(p);
        const types = sick
          ? [pick(["ear", "ear", "gastro", "gastro", "skin", "eyes", "throat"] as const)]
          : [];
        symptoms.push({ day: 1, types, sawDoctor: sick && chance(0.25), at: new Date(end.getTime() + 86400_000) });
        if (chance(0.6)) {
          symptoms.push({ day: 3, types, sawDoctor: false, at: new Date(end.getTime() + 3 * 86400_000) });
        }
      }

      sessions.push({
        _id: randomUUID(),
        userId: user._id,
        spotId: spot._id,
        activity: user.activity,
        startedAt: start,
        endedAt: end,
        durationMin,
        crowd: {
          swimmers: summer ? pick(CROWD_BUCKETS) : pick(["0", "0", "1-5"] as const),
          riders: pick(summer ? (["6-20", "20+"] as const) : (["1-5", "6-20"] as const)),
          fishingBoats: pick(["0", "0", "1-5"] as const),
          leisureBoats: summer ? pick(["0", "1-5", "6-20"] as const) : "0",
          sailBoats: summer ? pick(["0", "1-5"] as const) : "0",
        },
        products: [
          ...(summer || chance(0.3) ? ["sunscreen"] : []),
          ...(chance(0.25) ? ["perfume"] : []),
          ...(chance(0.1) ? ["moisturizer"] : []),
        ],
        pollutions: [
          ...(chance(0.18) ? ["plastic"] : []),
          ...(heavyRain && chance(0.35) ? ["murky"] : []),
          ...(heavyRain && chance(0.2) ? ["foam"] : []),
          ...(chance(0.04) ? [pick(POLLUTIONS).id] : []),
        ].filter((v, i, a) => a.indexOf(v) === i),
        swallowed,
        conditions: {
          waveHeight: Math.round(between(0.5, summer ? 1.6 : 3.2) * 10) / 10,
          wavePeriod: Math.round(between(7, 15)),
          seaTemperature: SEA_TEMP_BY_MONTH[month] + Math.round(between(-1, 1) * 10) / 10,
          windSpeed: Math.round(between(4, 35)),
          rain72h,
          uv: UV_BY_MONTH[month],
        },
        risk: { score: risk.score, level: risk.level },
        exposure: exposure(durationMin, risk.score),
        symptoms,
        createdAt: end,
        demo: true,
      });
    }
  }
  await sessionsCol.insertMany(sessions);

  const reports: ReportDoc[] = Array.from({ length: 64 }, () => {
    const createdAt = new Date(now.getTime() - between(3, 365) * 86400_000); // jamais dans les 48 h : n'altère pas le risque en direct
    return {
      _id: randomUUID(),
      spotId: pick(spots)._id,
      userId: pick(users)._id,
      types: [pick(POLLUTIONS).id],
      createdAt,
      demo: true,
    };
  });
  await reportsCol.insertMany(reports);

  await Promise.all([
    sessionsCol.createIndex({ userId: 1, startedAt: -1 }),
    sessionsCol.createIndex({ spotId: 1, startedAt: -1 }),
    sessionsCol.createIndex({ demo: 1 }),
    reportsCol.createIndex({ spotId: 1, createdAt: -1 }),
  ]);

  // Comptes de l'Espace Surfrider (en base, mots de passe hachés), créés une seule fois.
  const accounts: { email?: string; password?: string; name: string; role: StaffRole }[] = [
    { email: process.env.SURFRIDER_ADMIN_EMAIL, password: process.env.SURFRIDER_ADMIN_PASSWORD, name: "Camille Etcheverry", role: "admin" },
    { email: process.env.SURFRIDER_ANALYST_EMAIL, password: process.env.SURFRIDER_ANALYST_PASSWORD, name: "Malo Le Gall", role: "analyste" },
  ];
  for (const account of accounts) {
    if (!account.email || !account.password) continue;
    try {
      await createStaff({ email: account.email, password: account.password, name: account.name, role: account.role });
      console.log(`✔ Compte ${account.role} créé : ${account.email}`);
    } catch (error) {
      if (error instanceof StaffError && error.code === "email-taken") console.log(`  Compte déjà présent : ${account.email}`);
      else throw error;
    }
  }

  const symptomatic = sessions.filter((s) => s.symptoms.some((e) => e.types.length > 0)).length;
  console.log(
    `✔ Démo : ${users.length} surfeurs, ${sessions.length} sessions (${symptomatic} avec symptômes), ${reports.length} signalements — tous marqués demo: true`,
  );
  console.log(`  Symptômes possibles : ${SYMPTOMS.map((s) => s.id).join(", ")}`);
}

main()
  .then(async () => (await getClient()).close())
  .catch(async (error) => {
    console.error(error);
    (await getClient()).close();
    process.exit(1);
  });
