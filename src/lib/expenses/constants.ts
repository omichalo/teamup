export const EXPENSE_CLAIMS_COLLECTION = "expenseClaims";

export const EXPENSE_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

/** Nombre max de justificatifs par ligne de dépense. */
export const EXPENSE_ATTACHMENT_MAX_PER_LINE = 10;

export const EXPENSE_ATTACHMENT_ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export type ExpenseAttachmentMime =
  (typeof EXPENSE_ATTACHMENT_ALLOWED_TYPES)[number];

export const EXPENSE_ATTACHMENT_EXTENSION: Record<ExpenseAttachmentMime, string> =
  {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "application/pdf": "pdf",
  };

export const EXPENSE_ATTESTATION_TEXT =
  "Je certifie sur l'honneur que les dépenses déclarées sont réelles, engagées exclusivement pour les besoins de l'association SQY Ping, et qu'elles n'ont fait l'objet d'aucun autre remboursement.";
