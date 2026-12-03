import { connection } from "next/server";
import { getSpotsLive } from "@/lib/data";
import { json } from "@/lib/api";

/** Spots avec conditions et risque courant (API ouverte, sans donnée personnelle). */
export async function GET() {
  await connection();
  const live = await getSpotsLive(new Date());
  return json(
    live.map(({ spot, conditions, risk }) => ({
      id: spot._id,
      name: spot.name,
      city: spot.city,
      region: spot.region,
      lat: spot.lat,
      lon: spot.lon,
      officialQuality: spot.qsb.quality,
      risk,
      conditions: conditions && {
        hour: conditions.hour,
        waveHeight: conditions.waveHeight,
        wavePeriod: conditions.wavePeriod,
        seaTemperature: conditions.seaTemperature,
        windSpeed: conditions.windSpeed,
        rain72h: conditions.rain72h,
        uv: conditions.uv,
      },
    })),
  );
}
