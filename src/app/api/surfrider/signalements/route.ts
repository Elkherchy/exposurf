import { connection, type NextRequest } from "next/server";
import { includeDemoPref, isSurfrider } from "@/lib/auth";
import { listReports } from "@/lib/data";
import { fail, json } from "@/lib/api";

/** Signalements de pollution, du plus récent au plus ancien : /api/surfrider/signalements?limit=50 */
export async function GET(request: NextRequest) {
  await connection();
  if (!(await isSurfrider())) return fail(401, "Accès réservé à Surfrider");
  const p = request.nextUrl.searchParams;
  const reports = await listReports(
    p.has("demo") ? p.get("demo") !== "0" : await includeDemoPref(),
    Math.min(500, Math.max(1, Number(p.get("limit")) || 100)),
  );
  // Aucun identifiant de surfeur dans la réponse.
  return json(
    reports.map((r) => ({
      _id: r._id,
      createdAt: r.createdAt,
      types: r.types,
      comment: r.comment ?? null,
      demo: Boolean(r.demo),
      spot: r.spot ? { id: r.spot._id, name: r.spot.name, city: r.spot.city } : null,
    })),
  );
}
