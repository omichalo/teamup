import nacl from "tweetnacl";
import {
  isFreshDiscordTimestamp,
  verifyDiscordSignature,
} from "@/app/api/discord/interactions/signature";

const NOW_MS = 1_700_000_000_000;

function signedRequest(timestamp: string, body: string) {
  const keyPair = nacl.sign.keyPair();
  const message = Uint8Array.from(Buffer.from(timestamp + body, "utf8"));
  const signature = Buffer.from(
    nacl.sign.detached(message, keyPair.secretKey)
  ).toString("hex");
  const publicKey = Buffer.from(keyPair.publicKey).toString("hex");
  return { signature, publicKey };
}

describe("verifyDiscordSignature", () => {
  it("accepte une signature fraîche et refuse un rejeu trop ancien", () => {
    const body = "{}";
    const fresh = String(Math.floor(NOW_MS / 1000));
    const { signature, publicKey } = signedRequest(fresh, body);

    expect(verifyDiscordSignature(body, signature, fresh, publicKey, NOW_MS)).toBe(true);

    const stale = String(Math.floor(NOW_MS / 1000) - 10 * 60);
    const staleSigned = signedRequest(stale, body);
    expect(
      verifyDiscordSignature(body, staleSigned.signature, stale, staleSigned.publicKey, NOW_MS)
    ).toBe(false);
  });

  it("refuse un horodatage non numérique", () => {
    expect(isFreshDiscordTimestamp("not-a-time", NOW_MS)).toBe(false);
  });
});
