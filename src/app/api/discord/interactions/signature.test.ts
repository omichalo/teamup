import { isDiscordInteractionTimestampFresh } from "./signature";

describe("isDiscordInteractionTimestampFresh", () => {
  const now = 1_700_000_000_000;

  it("accepte un horodatage en secondes dans la fenêtre", () => {
    expect(
      isDiscordInteractionTimestampFresh(String(Math.floor(now / 1000)), now)
    ).toBe(true);
  });

  it("refuse un rejeu de plus de 5 minutes", () => {
    const staleSeconds = Math.floor(now / 1000) - 5 * 60 - 5;
    expect(isDiscordInteractionTimestampFresh(String(staleSeconds), now)).toBe(
      false
    );
  });

  it("refuse un horodatage non numérique", () => {
    expect(isDiscordInteractionTimestampFresh("not-a-time", now)).toBe(false);
  });
});
