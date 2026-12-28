import { randomUUID } from "crypto";
import { getStorageBucketAdmin } from "@/lib/firebase-admin";

const MAX_BYTES = 5 * 1024 * 1024;

function detectImageMime(buffer: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

const EXTENSION: Record<"image/jpeg" | "image/png" | "image/webp", string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function assertEquipmentImagePath(storagePath: string, productId: string): void {
  const pattern = new RegExp(
    `^equipment-products/${productId}/[a-zA-Z0-9-]+\\.(jpg|png|webp)$`
  );
  if (!pattern.test(storagePath)) {
    throw new Error("Chemin image invalide");
  }
}

export async function uploadEquipmentProductImage(params: {
  productId: string;
  uid: string;
  buffer: Buffer;
}): Promise<{ storagePath: string; contentType: string }> {
  if (params.buffer.byteLength === 0 || params.buffer.byteLength > MAX_BYTES) {
    throw new Error("Image trop volumineuse (max 5 Mo)");
  }
  const mime = detectImageMime(params.buffer);
  if (!mime) {
    throw new Error("Image JPEG, PNG ou WebP uniquement");
  }
  const objectPath = `equipment-products/${params.productId}/${randomUUID()}.${EXTENSION[mime]}`;
  const bucket = getStorageBucketAdmin();
  await bucket.file(objectPath).save(params.buffer, {
    metadata: {
      contentType: mime,
      metadata: { uploadedByUid: params.uid, productId: params.productId },
    },
  });
  return { storagePath: objectPath, contentType: mime };
}

export async function readEquipmentProductImage(
  storagePath: string,
  productId: string
): Promise<{ buffer: Buffer; contentType: string }> {
  assertEquipmentImagePath(storagePath, productId);
  const bucket = getStorageBucketAdmin();
  const file = bucket.file(storagePath);
  const [buffer] = await file.download();
  const [metadata] = await file.getMetadata();
  const contentType =
    typeof metadata.contentType === "string"
      ? metadata.contentType
      : "application/octet-stream";
  return { buffer, contentType };
}
