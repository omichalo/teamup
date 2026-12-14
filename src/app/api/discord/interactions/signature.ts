import nacl from "tweetnacl";

/** Rejeu : une interaction signée trop ancienne est refusée. */
export const DISCORD_INTERACTION_MAX_SKEW_MS = 5 * 60 * 1000;

export function isDiscordInteractionTimestampFresh(
  timestamp: string,
  nowMs: number = Date.now()
): boolean {
  if (!/^\d{1,16}$/.test(timestamp)) {
    return false;
  }
  const raw = Number(timestamp);
  if (!Number.isFinite(raw)) {
    return false;
  }
  const timestampMs = raw > 1_000_000_000_000 ? raw : raw * 1000;
  return Math.abs(nowMs - timestampMs) <= DISCORD_INTERACTION_MAX_SKEW_MS;
}

export function verifyDiscordSignature(
  body: string,
  signature: string,
  timestamp: string,
  publicKey: string
): boolean {
  try {
    const message = timestamp + body;
    const signatureBytes = hexToUint8Array(signature);
    const publicKeyBytes = hexToUint8Array(publicKey);

    return nacl.sign.detached.verify(
      new TextEncoder().encode(message),
      signatureBytes,
      publicKeyBytes
    );
  } catch (error) {
    console.error(
      "[Discord Interactions] Erreur lors de la vérification de signature:",
      error
    );
    return false;
  }
}

function hexToUint8Array(hex: string): Uint8Array {
  const matches = hex.match(/.{1,2}/g);
  if (!matches) {
    throw new Error(`Invalid hex string: ${hex}`);
  }
  return new Uint8Array(matches.map((byte) => parseInt(byte, 16)));
}
