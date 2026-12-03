import { collections } from "./data";

/** Points limités par jour et par spot. Ni les symptômes ni leur gravité ne rapportent de points. */
export async function getGuardians(spotId: string, viewerId?: string) {
  const { sessions, reports } = await collections();
  const [rides, observations] = await Promise.all([
    sessions.aggregate<{ _id: { user: string; day: string }; count: number }>([
      { $match: { spotId, demo: { $ne: true }, "tracking.source": { $ne: "watch_demo" } } },
      { $group: { _id: { user: "$userId", day: { $dateToString: { date: "$startedAt", format: "%Y-%m-%d", timezone: "Europe/Paris" } } }, count: { $sum: 1 } } },
    ]).toArray(),
    reports.aggregate<{ _id: { user: string; day: string }; count: number }>([
      { $match: { spotId, userId: { $ne: null }, demo: { $ne: true } } },
      { $group: { _id: { user: "$userId", day: { $dateToString: { date: "$createdAt", format: "%Y-%m-%d", timezone: "Europe/Paris" } } }, count: { $sum: 1 } } },
    ]).toArray(),
  ]);
  const scores = new Map<string, number>();
  for (const r of rides) scores.set(r._id.user, (scores.get(r._id.user) ?? 0) + 10);
  for (const r of observations) scores.set(r._id.user, (scores.get(r._id.user) ?? 0) + 5);
  const ranked = [...scores].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const mine = viewerId ? ranked.findIndex(([id]) => id === viewerId) : -1;
  // Aucun identifiant utilisateur ni pseudo n'est envoyé au navigateur.
  return { leaders: ranked.slice(0, 5).map(([id, points], index) => ({ rank: index + 1, label: id === viewerId ? "Vous" : `Gardien ${String(index + 1).padStart(2, "0")}`, points, mine: id === viewerId })), mine: mine >= 0 ? { rank: mine + 1, points: ranked[mine][1] } : null };
}
