import type { EquipmentOrder } from "./types";

export type EquipmentCheckoutSession = {
  id: string;
  url: string | null;
};

function requireStripeKey(): string {
  const value = process.env.STRIPE_SECRET_KEY;
  if (!value) throw new Error("Missing environment variable: STRIPE_SECRET_KEY");
  return value;
}

export async function createEquipmentCheckoutSession(params: {
  order: EquipmentOrder;
  successUrl: string;
  cancelUrl: string;
  customerEmail: string | null;
}): Promise<EquipmentCheckoutSession> {
  if (params.order.totalCents <= 0) {
    throw new Error("Montant de commande invalide");
  }
  const body = new URLSearchParams();
  body.set("mode", "payment");
  body.set("success_url", params.successUrl);
  body.set("cancel_url", params.cancelUrl);
  body.set("client_reference_id", params.order.id);
  body.set("metadata[kind]", "equipment");
  body.set("metadata[orderId]", params.order.id);
  body.set("payment_intent_data[metadata][kind]", "equipment");
  body.set("payment_intent_data[metadata][orderId]", params.order.id);
  if (params.customerEmail) {
    body.set("customer_email", params.customerEmail);
  }
  body.set(
    "expires_at",
    String(Math.floor(Date.now() / 1000) + 24 * 60 * 60)
  );
  params.order.lines.forEach((line, index) => {
    body.set(`line_items[${index}][quantity]`, String(line.quantity));
    body.set(`line_items[${index}][price_data][currency]`, "eur");
    body.set(
      `line_items[${index}][price_data][unit_amount]`,
      String(line.unitPriceCents)
    );
    body.set(
      `line_items[${index}][price_data][product_data][name]`,
      `${line.name} (${line.variantLabel})`
    );
  });

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requireStripeKey()}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  const json = (await response.json()) as EquipmentCheckoutSession & {
    error?: { message?: string };
  };
  if (!response.ok) {
    throw new Error(json.error?.message || "Impossible de créer le paiement");
  }
  return { id: json.id, url: json.url };
}
