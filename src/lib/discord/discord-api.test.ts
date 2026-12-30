import { discordApiFetch, hasDiscordBotConfig } from "@/lib/discord/discord-api";

describe("discordApiFetch dry-run", () => {
  const originalMode = process.env.TEAMUP_DISCORD_MODE;
  const originalToken = process.env.DISCORD_TOKEN;
  const originalServer = process.env.DISCORD_SERVER_ID;
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env.TEAMUP_DISCORD_MODE = "dry-run";
    delete process.env.DISCORD_TOKEN;
    delete process.env.DISCORD_SERVER_ID;
    global.fetch = jest.fn() as unknown as typeof fetch;
  });

  afterEach(() => {
    if (originalMode === undefined) {
      delete process.env.TEAMUP_DISCORD_MODE;
    } else {
      process.env.TEAMUP_DISCORD_MODE = originalMode;
    }
    if (originalToken === undefined) {
      delete process.env.DISCORD_TOKEN;
    } else {
      process.env.DISCORD_TOKEN = originalToken;
    }
    if (originalServer === undefined) {
      delete process.env.DISCORD_SERVER_ID;
    } else {
      process.env.DISCORD_SERVER_ID = originalServer;
    }
    global.fetch = originalFetch;
  });

  it("n'appelle pas le réseau et n'exige pas de token", async () => {
    expect(hasDiscordBotConfig(true)).toBe(true);
    const members = await discordApiFetch(
      "https://discord.com/api/v10/guilds/guild/members?limit=1"
    );
    const created = await discordApiFetch(
      "https://discord.com/api/v10/channels/chan/messages",
      { method: "POST", body: "{}" }
    );
    expect(await members.json()).toEqual([]);
    expect(await created.json()).toEqual({ id: "dry-run", dryRun: true });
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
