import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSpots, getUserBadges, getUserOverview } from "@/lib/data";
import { fail, json } from "@/lib/api";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return fail(401, "Créez d’abord votre profil");
  const [overview, goals, spots] = await Promise.all([getUserOverview(user._id, new Date(), request.nextUrl.searchParams.get("session") ?? undefined), getUserBadges(user._id, new Date()), getSpots()]);
  const names = new Map(spots.map((s) => [s._id, s.name]));
  const { pendingCheck, sessions, ...stats } = overview;
  return json({ profile: { pseudo: user.pseudo, activity: user.activity, consentHealth: user.consentHealth }, stats, goals, sessions: sessions.map(({ userId: _userId, ...session }) => ({ ...session, spotName: names.get(session.spotId) ?? session.spotId })), pendingCheck: user.consentHealth && pendingCheck ? { sessionId: pendingCheck.session._id, spotName: names.get(pendingCheck.session.spotId), day: pendingCheck.day } : null, updatedAt: new Date() }, { headers: { "Cache-Control": "no-store" } });
}
