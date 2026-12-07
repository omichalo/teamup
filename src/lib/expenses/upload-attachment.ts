import { randomUUID } from "crypto";
import { getStorageBucketAdmin } from "@/lib/firebase-admin";
import {
  EXPENSE_ATTACHMENT_EXTENSION,
  EXPENSE_ATTACHMENT_MAX_BYTES,
} from "./constants";
import { detectExpenseAttachmentMime } from "./detect-attachment-mime";
import { assertExpenseReceiptStoragePath } from "./storage-path";
import type { ExpenseAttachment } from "./types";

export async function uploadExpenseAttachment(params: {
  uid: string;
  claimId: string;
  buffer: Buffer;
  /** Content-Type navigateur — ignoré si les magic bytes divergent. */
  contentType: string;
  fileName: string;
}): Promise<ExpenseAttachment> {
  if (params.buffer.byteLength > EXPENSE_ATTACHMENT_MAX_BYTES) {
    throw new Error("Fichier trop volumineux (max 10 Mo)");
  }
  if (params.buffer.byteLength === 0) {
    throw new Error("Fichier vide");
  }

  const detected = detectExpenseAttachmentMime(params.buffer);
  if (!detected) {
    throw new Error("Type de fichier non supporté (JPEG, PNG, WebP ou PDF)");
  }

  const extension = EXPENSE_ATTACHMENT_EXTENSION[detected];
  const id = randomUUID();
  const objectPath = `expense-receipts/${params.uid}/${params.claimId}/${id}.${extension}`;
  assertExpenseReceiptStoragePath(objectPath, {
    uid: params.uid,
    claimId: params.claimId,
  });

  const bucket = getStorageBucketAdmin();
  const [bucketExists] = await bucket.exists();
  if (!bucketExists) {
    throw new Error(
      "Le bucket Storage n'existe pas. Activez Firebase Storage ou définissez FIREBASE_STORAGE_BUCKET."
    );
  }

  const file = bucket.file(objectPath);
  await file.save(params.buffer, {
    metadata: {
      contentType: detected,
      metadata: {
        uploadedByUid: params.uid,
        claimId: params.claimId,
      },
    },
  });

  const safeName =
    params.fileName.trim().slice(0, 180) || `justificatif.${extension}`;

  return {
    id,
    storagePath: objectPath,
    mimeType: detected,
    sizeBytes: params.buffer.byteLength,
    fileName: safeName,
    uploadedByUid: params.uid,
    createdAt: new Date().toISOString(),
  };
}

export async function deleteExpenseAttachmentObject(
  storagePath: string
): Promise<void> {
  assertExpenseReceiptStoragePath(storagePath);
  const bucket = getStorageBucketAdmin();
  try {
    await bucket.file(storagePath).delete({ ignoreNotFound: true });
  } catch (error) {
    console.error("[expenses] deleteAttachmentObject", error);
  }
}

export async function readExpenseAttachmentBuffer(
  storagePath: string,
  opts?: { uid?: string; claimId?: string }
): Promise<{ buffer: Buffer; contentType: string }> {
  assertExpenseReceiptStoragePath(storagePath, opts);
  const bucket = getStorageBucketAdmin();
  const file = bucket.file(storagePath);
  const [buffer] = await file.download();
  const [metadata] = await file.getMetadata();
  const contentType =
    typeof metadata.contentType === "string" && metadata.contentType.length > 0
      ? metadata.contentType
      : "application/octet-stream";
  return { buffer, contentType };
}
