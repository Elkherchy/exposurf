import { connection, type NextRequest } from "next/server";
import { includeDemoPref, isSurfrider } from "@/lib/auth";
import { listSessions } from "@/lib/data";
import { fail, json } from "@/lib/api";

/**
 * Sessions anonymisées pour l'Espace Surfrider (mêmes filtres que la page Sessions).
 * /api/surfrider/sessions?q=anglet&spot=anglet-la-barre&saison=off&symptoms=1&limit=100
 */
export async function GET(request: NextRequest) {
  await connection();
  if (!(await isSurfrider())) return fail(401, "Accès réservé à Surfrider");
  const p = request.nextUrl.searchParams;
  const season = p.get("saison");
  const { rows, total } = await listSessions({
    includeDemo: p.has("demo") ? p.get("demo") !== "0" : await includeDemoPref(),
    q: p.get("q") ?? undefined,
    spot: p.get("spot") ?? undefined,
    season: season === "in" || season === "off" ? season : undefined,
    symptoms: p.get("symptoms") === "1",
    limit: Math.min(500, Math.max(1, Number(p.get("limit")) || 100)),
  });
  return json({
    total,
    rows: rows.map(({ spot, ...s }) => ({ ...s, spot: spot ? { id: spot._id, name: spot.name, city: spot.city } : null })),
  });
}
