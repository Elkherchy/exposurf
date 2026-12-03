import { connection, type NextRequest } from "next/server";
import { getSpot, getSpotLive } from "@/lib/data";
import { safetyAlerts } from "@/lib/risk";
import { fail, json } from "@/lib/api";

/** Conditions détaillées d'un spot : /api/conditions?spot=anglet-la-barre */
export async function GET(request: NextRequest) {
  await connection();
  const id = request.nextUrl.searchParams.get("spot");
  if (!id) return fail(400, "Paramètre « spot » manquant");
  const spot = await getSpot(id);
  if (!spot) return fail(404, "Spot inconnu");

  const { conditions, risk, communityAlert } = await getSpotLive(spot, new Date());
  return json({
    spot: { id: spot._id, name: spot.name, city: spot.city, officialQuality: spot.qsb.quality },
    conditions,
    risk,
    communityAlert,
    webcam: spot.webcam ?? null,
    updatedAt: new Date(),
    alerts: safetyAlerts({ uvMax: conditions?.uvMax ?? null, seaTemperature: conditions?.seaTemperature ?? null }),
  }, { headers: { "Cache-Control": "no-store" } });
}
