/**
 * Objectifs et badges du surfeur, calculés à partir de ses vraies sessions (rien n'est stocké à part) :
 * ils récompensent ce qui sert Surfrider — remplir la fiche, surfer hors saison, suivre sa santé, signaler.
 */

export interface ProgressSession {
  startedAt: Date;
  spotId: string;
  /** Mois de la session hors de la saison de surveillance officielle (juin à septembre). */
  offSeason: boolean;
  /** Au moins un suivi santé J+1 ou J+2 répondu. */
  followedUp: boolean;
  /** Pollution cochée dans la fiche. */
  sawPollution: boolean;
}

export interface Badge {
  id: string;
  label: string;
  /** Ce qu'il faut faire, à l'infinitif. */
  hint: string;
  value: number;
  target: number;
  earned: boolean;
}

export function badgesOf(sessions: ProgressSession[], reports: number, weekStreak: number): Badge[] {
  const count = sessions.length;
  const offSeason = sessions.filter((s) => s.offSeason).length;
  const followed = sessions.filter((s) => s.followedUp).length;
  const pollution = sessions.filter((s) => s.sawPollution).length + reports;
  const spots = new Set(sessions.map((s) => s.spotId)).size;
  const make = (id: string, label: string, hint: string, value: number, target: number): Badge => ({
    id,
    label,
    hint,
    value: Math.min(value, target),
    target,
    earned: value >= target,
  });
  return [
    make("premiere", "Première fiche", "Partager une session avec Surfrider", count, 1),
    make("hors-saison", "Hors saison", "Surfer d’octobre à mai, quand personne ne contrôle l’eau", offSeason, 1),
    make("sante", "Suivi santé", "Répondre au suivi J+1 ou J+2", followed, 1),
    make("oeil", "Œil ouvert", "Signaler une pollution", pollution, 1),
    make("habitue", "Habitué·e", "Partager 5 sessions", count, 5),
    make("serie", "Trois semaines", "Surfer trois semaines d’affilée", weekStreak, 3),
    make("explorateur", "Trois spots", "Partager des sessions sur 3 spots", spots, 3),
    make("sentinelle", "Sentinelle de l’eau", "Partager 5 sessions hors saison", offSeason, 5),
    make("pilier", "Pilier", "Partager 20 sessions", count, 20),
  ];
}

/** Badges obtenus grâce à la dernière session : présents après, absents avant. */
export function newlyEarned(before: Badge[], after: Badge[]): Badge[] {
  const had = new Set(before.filter((b) => b.earned).map((b) => b.id));
  return after.filter((b) => b.earned && !had.has(b.id));
}

/** Prochain objectif : le plus avancé parmi ceux qui restent. */
export function nextGoal(badges: Badge[]): Badge | null {
  const open = badges.filter((b) => !b.earned);
  if (open.length === 0) return null;
  return open.reduce((best, b) => (b.value / b.target > best.value / best.target ? b : best));
}
