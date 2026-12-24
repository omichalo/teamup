export const STRIPE_PAID_CHECKOUT_STATUSES = new Set([
  "paid",
  "no_payment_required",
]);

export type RetrievedCheckoutSession = {
  id: string;
  url: string | null;
  status: string | null;
  payment_status: string | null;
  amount_total: number | null;
  client_reference_id: string | null;
  invoice: string | null;
  metadata: Record<string, string>;
};

function requireStripeKey(): string {
  const value = process.env.STRIPE_SECRET_KEY;
  if (!value) {
    throw new Error("Missing environment variable: STRIPE_SECRET_KEY");
  }
  return value;
}

function asNullableString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function asMetadata(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  const entries = Object.entries(value as Record<string, unknown>).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string"
  );
  return Object.fromEntries(entries);
}

export function isCheckoutSessionPaid(session: {
  payment_status?: string | null;
}): boolean {
  return (
    typeof session.payment_status === "string" &&
    STRIPE_PAID_CHECKOUT_STATUSES.has(session.payment_status)
  );
}

export function isCheckoutSessionOpen(session: {
  status?: string | null;
  url?: string | null;
}): boolean {
  return session.status === "open" && Boolean(session.url);
}

/** Une session déjà payée bloque un nouveau Checkout seulement s’il ne reste rien à régler. */
export function storedPaidSessionBlocksNewCheckout(stillPayable: boolean): boolean {
  return !stillPayable;
}

export async function inspectStoredCheckoutSession(
  sessionId: string | null | undefined
): Promise<
  | { kind: "none" }
  | { kind: "paid"; session: RetrievedCheckoutSession }
  | { kind: "open"; url: string; session: RetrievedCheckoutSession }
  | { kind: "other"; session: RetrievedCheckoutSession }
> {
  if (!sessionId) return { kind: "none" };
  const session = await retrieveCheckoutSession(sessionId);
  if (isCheckoutSessionPaid(session)) {
    return { kind: "paid", session };
  }
  if (isCheckoutSessionOpen(session) && session.url) {
    return { kind: "open", url: session.url, session };
  }
  return { kind: "other", session };
}

export async function retrieveCheckoutSession(
  sessionId: string
): Promise<RetrievedCheckoutSession> {
  if (!sessionId.startsWith("cs_")) {
    throw new Error("Session Stripe invalide");
  }
  const response = await fetch(
    `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
    {
      headers: { Authorization: `Bearer ${requireStripeKey()}` },
      cache: "no-store",
    }
  );
  const json = (await response.json()) as Record<string, unknown> & {
    error?: { message?: string };
  };
  if (!response.ok) {
    throw new Error(json.error?.message || "Session Stripe introuvable");
  }
  const id = asNullableString(json.id);
  if (!id) {
    throw new Error("Session Stripe introuvable");
  }
  return {
    id,
    url: asNullableString(json.url),
    status: asNullableString(json.status),
    payment_status: asNullableString(json.payment_status),
    amount_total: typeof json.amount_total === "number" ? json.amount_total : null,
    client_reference_id: asNullableString(json.client_reference_id),
    invoice: asNullableString(json.invoice),
    metadata: asMetadata(json.metadata),
  };
}

/** Stripe only expires an open session. Always retrieve after the request so
 * callers can distinguish expiration from a payment that won the race. */
export async function expireCheckoutSession(sessionId: string): Promise<RetrievedCheckoutSession> {
  const before = await retrieveCheckoutSession(sessionId);
  if (before.status !== "open" || isCheckoutSessionPaid(before)) return before;
  const response = await fetch(
    `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}/expire`,
    { method: "POST", headers: { Authorization: `Bearer ${requireStripeKey()}` }, cache: "no-store" }
  );
  const current = await retrieveCheckoutSession(sessionId);
  if (!response.ok && current.status === "open" && !isCheckoutSessionPaid(current)) {
    throw new Error("Impossible de fermer le paiement Stripe en cours");
  }
  return current;
}
