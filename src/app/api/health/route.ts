import { getDb } from "@/lib/mongodb";
import { json } from "@/lib/api";
import { connection } from "next/server";

export async function GET() {
  await connection();
  try {
    await (await getDb()).command({ ping: 1 }, { timeoutMS: 3000 });
    return json({ status: "ok", database: "connected" }, { headers: { "Cache-Control": "no-store" } });
  } catch { return json({ status: "unavailable", database: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
