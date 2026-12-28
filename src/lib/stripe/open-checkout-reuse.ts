import {
  expireCheckoutSession,
  isCheckoutSessionPaid,
  type RetrievedCheckoutSession,
} from "@/lib/stripe/checkout-session";

/** Montant encore porté par une session ouverte, ou null s’il est inconnu. */
export function openCheckoutAmountCents(session: {
  amount_total: number | null;
  metadata: Record<string, string>;
}): number | null {
  if (typeof session.amount_total === "number" && session.amount_total > 0) {
    return session.amount_total;
  }
  const raw = session.metadata.expectedAmountCents;
  if (raw && /^\d+$/.test(raw)) {
    const parsed = Number(raw);
    return parsed > 0 ? parsed : null;
  }
  return null;
}

export function openCheckoutMatchesRequestedAmount(
  session: {
    amount_total: number | null;
    metadata: Record<string, string>;
  },
  requestedCents: number
): boolean {
  const current = openCheckoutAmountCents(session);
  return current != null && current === requestedCents;
}

/**
 * Ferme une session ouverte dont le montant n’est plus le bon.
 * Si le paiement a gagné la course, l’appelant doit rapprocher le dossier.
 */
export async function expireOpenCheckoutIfAmountChanged(params: {
  session: RetrievedCheckoutSession;
  requestedCents: number;
}): Promise<"reuse" | "replaced" | "paid"> {
  if (openCheckoutMatchesRequestedAmount(params.session, params.requestedCents)) {
    return "reuse";
  }
  const closed = await expireCheckoutSession(params.session.id);
  if (isCheckoutSessionPaid(closed)) {
    return "paid";
  }
  if (closed.status === "expired") {
    return "replaced";
  }
  throw new Error("Un paiement Stripe est encore en cours de confirmation.");
}
