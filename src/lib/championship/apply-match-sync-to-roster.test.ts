import { rosterSetOptions } from "./apply-match-sync-to-roster";

describe("apply-match-sync-to-roster", () => {
  it("replaces top-level fields instead of deep-merging nested maps", () => {
    const payload = {
      masculineMatchesByTeamByPhase: { aller: { 11: 1, 17: 1 } },
      personKey: "7894577",
    };
    expect(rosterSetOptions(payload)).toEqual({
      mergeFields: ["masculineMatchesByTeamByPhase", "personKey"],
    });
  });
});
