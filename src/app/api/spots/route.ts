import { connection } from "next/server";
import { getSpotsLive } from "@/lib/data";
import { json } from "@/lib/api";

/** Spots avec conditions et risque courant (API ouverte, sans donnée personnelle). */
export async function GET() {
  await connection();
  const live = await getSpotsLive(new Date());
  return json(
    live.map(({ spot, conditions, risk, communityAlert }) => ({
      id: spot._id,
      name: spot.name,
      city: spot.city,
      region: spot.region,
      lat: spot.lat,
      lon: spot.lon,
      officialQuality: spot.qsb.quality,
      risk,
      conditions,
      communityAlert,
      webcam: spot.webcam ?? null,
      updatedAt: new Date(),
    })), { headers: { "Cache-Control": "no-store" } },
  );
}
