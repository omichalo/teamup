const EXPENSE_RECEIPT_PATH =
  /^expense-receipts\/([^/]+)\/([^/]+)\/[^/]+\.(jpg|png|webp|pdf)$/;

/**
 * Valide un chemin Storage de justificatif avant lecture/suppression Admin.
 */
export function assertExpenseReceiptStoragePath(
  storagePath: string,
  opts?: { uid?: string; claimId?: string }
): void {
  const match = EXPENSE_RECEIPT_PATH.exec(storagePath);
  if (!match) {
    throw new Error("Chemin Storage de justificatif invalide");
  }
  const [, pathUid, pathClaimId] = match;
  if (opts?.uid && pathUid !== opts.uid) {
    throw new Error("Chemin Storage incohérent (utilisateur)");
  }
  if (opts?.claimId && pathClaimId !== opts.claimId) {
    throw new Error("Chemin Storage incohérent (note)");
  }
}
