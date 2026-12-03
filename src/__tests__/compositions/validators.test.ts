import {
  calculateFutureBurnout,
  calculateFutureBurnoutParis,
  isMatchPlayed,
  willBecomeBurnedAfterMatch,
} from "@/lib/compositions/validators";
import type { Match } from "@/types";

describe("validators helpers", () => {
  describe("calculateFutureBurnout", () => {
    it("returns the future burned team when adding a second match", () => {
      expect(calculateFutureBurnout(undefined, 4, "masculin")).toBeNull();
      expect(calculateFutureBurnout({ 4: 1 }, 4, "masculin")).toBe(4);
    });

    it("returns the second team number when player becomes burned", () => {
      const result = calculateFutureBurnout({ 4: 1, 6: 1 }, 4, "masculin");
      expect(result).toBe(4);
    });
  });

  describe("willBecomeBurnedAfterMatch", () => {
    it("shows the chip for a first burnout or when the burned team changes", () => {
      expect(willBecomeBurnedAfterMatch(null, 9)).toBe(true);
      expect(willBecomeBurnedAfterMatch(undefined, 9)).toBe(true);
      expect(willBecomeBurnedAfterMatch(null, null)).toBe(false);
      // Déjà brûlé au même niveau → pas de chip « Sera brûlé »
      expect(willBecomeBurnedAfterMatch(18, 18)).toBe(false);
      // BUI : brûlé 17, placé en 7 → futur 11
      expect(willBecomeBurnedAfterMatch(17, 11)).toBe(true);
    });
  });

  describe("calculateFutureBurnout BUI-like", () => {
    it("returns team 11 when placing a multi-match player into team 7", () => {
      expect(
        calculateFutureBurnout(
          { 11: 1, 17: 1, 19: 2, 23: 1 },
          7,
          "masculin"
        )
      ).toBe(11);
    });
  });

  describe("calculateFutureBurnoutParis", () => {
    it("returns null when there are no prior matches", () => {
      expect(calculateFutureBurnoutParis(undefined, 5, "masculin")).toBeNull();
    });

    it("returns highest team number where player will be burned", () => {
      const result = calculateFutureBurnoutParis({ 3: 3, 5: 1 }, 5, "masculin");
      expect(result).toBe(5);
    });
  });

  describe("isMatchPlayed", () => {
    const baseMatch: Match = {
      id: "1",
      opponent: "",
      phase: "aller",
      score: "0-0",
      journee: 1,
      result: "À VENIR",
    };

    it("detects played matches from players list", () => {
      const match: Match = {
        ...baseMatch,
        joueursSQY: [{ licence: "123" }],
      };
      expect(isMatchPlayed(match)).toBe(true);
    });

    it("detects played matches from a valid score", () => {
      const match: Match = {
        ...baseMatch,
        score: "3-1",
        result: "Victoire",
      };
      expect(isMatchPlayed(match)).toBe(true);
    });

    it("returns false when score and players are missing", () => {
      expect(isMatchPlayed(baseMatch)).toBe(false);
    });
  });
});
