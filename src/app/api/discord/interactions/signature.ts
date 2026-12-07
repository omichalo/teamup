import nacl from "tweetnacl";

const DISCORD_SIGNATURE_TOLERANCE_SEC = 5 * 60;

export function isFreshDiscordTimestamp(
  timestamp: string,
  nowMs: number = Date.now()
): boolean {
  if (!/^\d{1,12}$/.test(timestamp)) {
    return false;
  }
  const timestampSec = Number(timestamp);
  if (!Number.isFinite(timestampSec)) {
    return false;
  }
  return Math.abs(nowMs / 1000 - timestampSec) <= DISCORD_SIGNATURE_TOLERANCE_SEC;
}

export function verifyDiscordSignature(
  body: string,
  signature: string,
  timestamp: string,
  publicKey: string,
  nowMs: number = Date.now()
): boolean {
  if (!isFreshDiscordTimestamp(timestamp, nowMs)) {
    return false;
  }

  try {
    const message = timestamp + body;
    const signatureBytes = hexToUint8Array(signature);
    const publicKeyBytes = hexToUint8Array(publicKey);

    return nacl.sign.detached.verify(
      utf8Bytes(message),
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

function utf8Bytes(value: string): Uint8Array {
  return Uint8Array.from(Buffer.from(value, "utf8"));
}

function hexToUint8Array(hex: string): Uint8Array {
  const matches = hex.match(/.{1,2}/g);
  if (!matches) {
    throw new Error("Invalid hex string");
  }
  return new Uint8Array(matches.map((byte) => parseInt(byte, 16)));
}
