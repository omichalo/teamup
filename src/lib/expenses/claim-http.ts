import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  toPublicExpenseAttachment,
  toPublicExpenseClaim,
  type ExpenseAttachmentPublic,
  type ExpenseClaimPublic,
} from "./public-claim";
import type { ExpenseAttachment, ExpenseClaim } from "./types";

/** Réponse uniforme : note absente ou accès refusé → 404 (anti-oracle). */
export function expenseClaimNotFoundResponse() {
  return jsonNoStore({ error: "Note introuvable" }, { status: 404 });
}

export function expenseClaimJson(claim: ExpenseClaim, init?: { status?: number }) {
  return jsonNoStore(
    { claim: toPublicExpenseClaim(claim) },
    init?.status ? { status: init.status } : undefined
  );
}

export function expenseClaimWithAttachmentJson(params: {
  claim: ExpenseClaim;
  attachment: ExpenseAttachment;
}) {
  return jsonNoStore({
    claim: toPublicExpenseClaim(params.claim),
    attachment: toPublicExpenseAttachment(params.attachment),
  });
}

export type { ExpenseAttachmentPublic, ExpenseClaimPublic };
