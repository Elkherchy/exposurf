import { connection, type NextRequest } from "next/server";
import type { Filter } from "mongodb";
import { collections, isBathingSeason } from "@/lib/data";
import { includeDemoPref, isSurfrider } from "@/lib/auth";
import { fail } from "@/lib/api";
import type { SessionDoc } from "@/lib/domain";
import { advocacyPdf } from "@/lib/advocacy-pdf";

/**
 * Export anonymisé des sessions (US08) : aucun identifiant de surfeur.
 * /api/export?format=csv|json&from=2026-01-01&to=2026-12-31&q=anglet&spot=anglet-la-barre&demo=0&season=off&symptoms=1
 * Sans « demo », la préférence de l'Espace Surfrider s'applique.
 */
export async function GET(request: NextRequest) {
  await connection();
  if (!(await isSurfrider())) return fail(401, "Accès réservé à Surfrider");

  const params = request.nextUrl.searchParams;
  const format = params.get("format") === "pdf" ? "pdf" : params.get("format") === "json" ? "json" : "csv";
  const filter: Filter<SessionDoc> = {};
  const from = params.get("from");
  const to = params.get("to");
  const spot = params.get("spot");
  for (const date of [from, to]) {
    if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) return fail(400, "Date de filtre invalide");
  }
  if (from && to && from > to) return fail(400, "La date de début doit précéder la date de fin");
  if (from || to) {
    filter.startedAt = {};
    if (from) filter.startedAt.$gte = new Date(`${from}T00:00:00`);
    if (to) filter.startedAt.$lte = new Date(`${to}T23:59:59`);
  }
  const { sessions, spots } = await collections();
  const spotList = await spots.find({}, { projection: { name: 1, city: 1, region: 1, qsb: 1 } }).toArray();

  // Recherche texte (nom du spot ou ville), comme sur la page Sessions.
  const q = params.get("q")?.trim().toLowerCase();
  const allowed = spotList
    .filter((s) => (!q || s.name.toLowerCase().includes(q) || s.city.toLowerCase().includes(q)) && (!spot || s._id === spot))
    .map((s) => s._id);
  filter.spotId = { $in: allowed };

  const includeDemo = params.has("demo") ? params.get("demo") !== "0" : await includeDemoPref();
  if (!includeDemo) filter.demo = { $ne: true };
  if (params.get("symptoms") === "1") (filter as Record<string, unknown>)["symptoms.types.0"] = { $exists: true };
  const season = params.get("season");

  const list = await sessions.find(filter).sort({ startedAt: 1 }).toArray();
  const spotById = new Map(spotList.map((s) => [s._id, s]));

  const scoped = season === "off" || season === "in"
    ? list.filter((s) => (season === "in" ? isBathingSeason(s.startedAt) : !isBathingSeason(s.startedAt)))
    : list;

  const stamp = new Date().toISOString().slice(0, 10);
  if (format === "pdf") {
    const scope = [from ? `Du ${from}` : "Toutes dates", to ? `au ${to}` : "", spot ? `Spot : ${spotById.get(spot)?.name ?? spot}` : "Tous les spots", includeDemo ? "Démonstration incluse si présente." : "Sessions réelles uniquement.", season === "off" ? "Filtre hors saison (octobre-mai)." : season === "in" ? "Filtre saison (juin-septembre)." : "", params.get("symptoms") === "1" ? "Uniquement les sessions avec symptômes." : ""].filter(Boolean).join(" · ");
    return new Response(advocacyPdf(scoped, spotList, new Date(), scope) as BodyInit, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="ecume-plaidoyer-ue-${stamp}.pdf"`, "Cache-Control": "no-store" } });
  }

  const rows = scoped.map((s) => {
    const sp = spotById.get(s.spotId);
    const day = (d: 1 | 2 | 3) => s.symptoms.find((e) => e.day === d);
    return {
      session_id: s._id,
      date: s.startedAt.toISOString().slice(0, 10),
      debut: s.startedAt.toISOString(),
      fin: s.endedAt.toISOString(),
      duree_min: s.durationMin,
      saison_baignade: isBathingSeason(s.startedAt),
      spot: sp?.name ?? s.spotId,
      ville: sp?.city ?? "",
      departement: sp?.region ?? "",
      classement_officiel: sp?.qsb.quality ?? "",
      activite: s.activity,
      baigneurs: s.crowd.swimmers,
      pratiquants: s.crowd.riders,
      bateaux_peche: s.crowd.fishingBoats,
      bateaux_loisir: s.crowd.leisureBoats,
      bateaux_voile: s.crowd.sailBoats,
      produits: s.products.join("|"),
      pollutions_vues: s.pollutions.join("|"),
      eau_avalee: s.swallowed,
      houle_m: s.conditions.waveHeight,
      periode_s: s.conditions.wavePeriod,
      eau_c: s.conditions.seaTemperature,
      vent_kmh: s.conditions.windSpeed,
      pluie_72h_mm: s.conditions.rain72h,
      uv: s.conditions.uv,
      risque_score: s.risk.score,
      risque_niveau: s.risk.level,
      exposition: s.exposure,
      symptomes_j1: day(1) ? day(1)!.types.join("|") || "aucun" : "",
      symptomes_j2: day(2) ? day(2)!.types.join("|") || "aucun" : "",
      symptomes_j3: day(3) ? day(3)!.types.join("|") || "aucun" : "",
      consultation_medicale: s.symptoms.some((e) => e.sawDoctor),
      donnees_demo: Boolean(s.demo),
      suivi_source: s.tracking?.source ?? "manual",
      rame_secondes: s.tracking?.paddleSeconds ?? null,
      glisse_secondes: s.tracking?.ridingSeconds ?? null,
      vagues: s.tracking?.waves ?? null,
    };
  });

  if (format === "json") {
    return new Response(JSON.stringify(rows, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="ecume-sessions-${stamp}.json"`,
        "Cache-Control": "no-store",
      },
    });
  }

  // CSV au format attendu par Excel en français : séparateur « ; » et BOM UTF-8.
  const headers: (keyof (typeof rows)[number])[] = [
    "session_id", "date", "debut", "fin", "duree_min", "saison_baignade", "spot", "ville", "departement",
    "classement_officiel", "activite", "baigneurs", "pratiquants", "bateaux_peche", "bateaux_loisir", "bateaux_voile",
    "produits", "pollutions_vues", "eau_avalee", "houle_m", "periode_s", "eau_c", "vent_kmh", "pluie_72h_mm", "uv",
    "risque_score", "risque_niveau", "exposition", "symptomes_j1", "symptomes_j2", "symptomes_j3", "consultation_medicale",
    "donnees_demo", "suivi_source", "rame_secondes", "glisse_secondes", "vagues",
  ];
  const cell = (value: unknown) => {
    const text = value === null || value === undefined ? "" : String(value);
    return /[";\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  const csv = [headers.join(";"), ...rows.map((r) => headers.map((h) => cell(r[h as keyof typeof r])).join(";"))].join("\r\n");
  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ecume-sessions-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
