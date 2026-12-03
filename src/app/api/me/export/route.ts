import { collections } from "@/lib/data";
import { getCurrentUserId } from "@/lib/auth";
import { fail } from "@/lib/api";

/** Droit à la portabilité : toutes les données du surfeur, dans un fichier JSON. */
export async function GET() {
  const uid = await getCurrentUserId();
  if (!uid) return fail(401, "Aucun profil sur cet appareil");
  const { users, sessions, reports } = await collections();
  const [profile, mySessions, myReports] = await Promise.all([
    users.findOne({ _id: uid }),
    sessions.find({ userId: uid }).sort({ startedAt: -1 }).toArray(),
    reports.find({ userId: uid }).sort({ createdAt: -1 }).toArray(),
  ]);
  if (!profile) return fail(404, "Profil introuvable");
  const body = JSON.stringify({ exporteLe: new Date().toISOString(), profil: profile, sessions: mySessions, signalements: myReports }, null, 2);
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="exposurf-mes-donnees.json"`,
      "Cache-Control": "no-store",
    },
  });
}
