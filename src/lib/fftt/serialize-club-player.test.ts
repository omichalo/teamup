import {
  playerBelongsToClub,
  serializeClubPlayer,
} from "./serialize-club-player";

describe("serializeClubPlayer", () => {
  it("n'expose ni date de naissance ni mentions Discord", () => {
    const player = serializeClubPlayer("123", {
      prenom: "Ada",
      nom: "Lovelace",
      name: "Ada Lovelace",
      licence: "123",
      dateNaissance: "1990-01-01",
      lieuNaissance: "Paris",
      discordMentions: ["999"],
      points: 1500,
      numClub: "08781477",
    });

    expect(player.firstName).toBe("Ada");
    expect(player.points).toBe(1500);
    expect(player).not.toHaveProperty("dateNaissance");
    expect(player).not.toHaveProperty("lieuNaissance");
    expect(player).not.toHaveProperty("discordMentions");
  });
});

describe("playerBelongsToClub", () => {
  it("filtre sur numClub quand il est présent", () => {
    expect(playerBelongsToClub({ numClub: "08781477" }, "08781477")).toBe(true);
    expect(playerBelongsToClub({ numClub: "00000000" }, "08781477")).toBe(
      false,
    );
  });

  it("conserve les fiches club sans numClub", () => {
    expect(playerBelongsToClub({ listedInClub: true }, "08781477")).toBe(true);
    expect(playerBelongsToClub({ listedInClub: false }, "08781477")).toBe(
      false,
    );
  });
});
