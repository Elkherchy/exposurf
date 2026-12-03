import { describe, expect, it } from "vitest";
import { badgesOf, newlyEarned, nextGoal, type ProgressSession } from "./progress";

const session = (over: Partial<ProgressSession> = {}): ProgressSession => ({
  startedAt: new Date("2026-11-10T09:00:00Z"),
  spotId: "anglet-la-barre",
  offSeason: true,
  followedUp: false,
  sawPollution: false,
  ...over,
});

describe("objectifs du surfeur", () => {
  it("aucune session : rien d'obtenu, la première fiche est le prochain objectif", () => {
    const badges = badgesOf([], 0, 0);
    expect(badges.every((b) => !b.earned)).toBe(true);
    expect(nextGoal(badges)?.id).toBe("premiere");
  });

  it("une session hors saison débloque deux badges d'un coup", () => {
    const before = badgesOf([], 0, 0);
    const after = badgesOf([session()], 0, 1);
    expect(newlyEarned(before, after).map((b) => b.id)).toEqual(["premiere", "hors-saison"]);
  });

  it("un signalement hors session compte pour « Œil ouvert »", () => {
    expect(badgesOf([session()], 1, 1).find((b) => b.id === "oeil")?.earned).toBe(true);
  });

  it("la progression est plafonnée à l'objectif", () => {
    const many = Array.from({ length: 8 }, () => session());
    const habitue = badgesOf(many, 0, 1).find((b) => b.id === "habitue")!;
    expect(habitue).toMatchObject({ value: 5, target: 5, earned: true });
  });
});
