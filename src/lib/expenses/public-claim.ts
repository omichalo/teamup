import type { ExpenseAttachment, ExpenseClaim } from "./types";

/** Pièce jointe exposée au client (sans chemin Storage interne). */
export type ExpenseAttachmentPublic = Omit<ExpenseAttachment, "storagePath">;

export type ExpenseClaimPublic = Omit<ExpenseClaim, "attachments"> & {
  attachments: ExpenseAttachmentPublic[];
};

export function toPublicExpenseAttachment(
  attachment: ExpenseAttachment
): ExpenseAttachmentPublic {
  const { storagePath, ...rest } = attachment;
  void storagePath;
  return rest;
}

export function toPublicExpenseClaim(claim: ExpenseClaim): ExpenseClaimPublic {
  return {
    ...claim,
    attachments: claim.attachments.map(toPublicExpenseAttachment),
  };
}
