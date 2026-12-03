import { connection, type NextRequest } from "next/server";
import { getDashboard } from "@/lib/data";
import { isSurfrider } from "@/lib/auth";
import { fail, json } from "@/lib/api";

/** Agrégats du tableau de bord Surfrider (US07). */
export async function GET(request: NextRequest) {
  await connection();
  if (!(await isSurfrider())) return fail(401, "Accès réservé à Surfrider");
  const includeDemo = request.nextUrl.searchParams.get("demo") !== "0";
  return json(await getDashboard(new Date(), includeDemo));
}
