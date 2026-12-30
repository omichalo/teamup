import {
  isIsolatedAgentRuntime,
  resolveDiscordOutboundMode,
  resolveMailOutboundMode,
} from "@/lib/outbound-safety";

describe("outbound-safety", () => {
  it("reste live hors isolation", () => {
    expect(isIsolatedAgentRuntime({})).toBe(false);
    expect(resolveMailOutboundMode({})).toBe("live");
    expect(resolveDiscordOutboundMode({})).toBe("live");
  });

  it("passe en sink / dry-run sur émulateur ou Cloud Agent", () => {
    expect(
      resolveMailOutboundMode({
        NEXT_PUBLIC_USE_FIREBASE_EMULATORS: "true",
      })
    ).toBe("sink");
    expect(
      resolveDiscordOutboundMode({
        TEAMUP_CLOUD_AGENT: "true",
      })
    ).toBe("dry-run");
  });

  it("refuse le mode live en environnement isolé", () => {
    expect(() =>
      resolveMailOutboundMode({
        TEAMUP_CLOUD_AGENT: "true",
        TEAMUP_MAIL_MODE: "live",
      })
    ).toThrow(/SMTP réel/);
    expect(() =>
      resolveDiscordOutboundMode({
        NEXT_PUBLIC_USE_FIREBASE_EMULATORS: "true",
        TEAMUP_DISCORD_MODE: "live",
      })
    ).toThrow(/Discord réels/);
  });

  it("n'isole pas App Hosting même si un flag cloud est présent", () => {
    expect(
      isIsolatedAgentRuntime({
        FIREBASE_WEBAPP_CONFIG: "{}",
        TEAMUP_CLOUD_AGENT: "true",
      })
    ).toBe(false);
    expect(
      resolveMailOutboundMode({
        FIREBASE_WEBAPP_CONFIG: "{}",
        TEAMUP_CLOUD_AGENT: "true",
      })
    ).toBe("live");
  });
});
