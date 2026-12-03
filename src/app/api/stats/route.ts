import { connection, type NextRequest } from "next/server";
import { getDashboard } from "@/lib/data";
import { includeDemoPref, isSurfrider } from "@/lib/auth";
import { fail, json } from "@/lib/api";

/** Agrégats du tableau de bord Surfrider (US07). */
export async function GET(request: NextRequest) {
  await connection();
  if (!(await isSurfrider())) return fail(401, "Accès réservé à Surfrider");
  const params = request.nextUrl.searchParams;
  const includeDemo = params.has("demo") ? params.get("demo") === "1" : await includeDemoPref();
  const months = params.get("months") === "6" ? 6 : 12;
  return json(await getDashboard(new Date(), includeDemo, months), { headers: { "Cache-Control": "no-store" } });
}
