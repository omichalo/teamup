import { escapeHtml } from "@/lib/email/escape-html";
import type { EquipmentOrder } from "./types";
import { staffPlacedOrderForMember } from "./card-checkout";

export const EQUIPMENT_CART_SELF_HELPER =
  "Paiement par carte bancaire. Vous pouvez aussi régler au club par chèque ou espèces.";

export function equipmentCartMemberHelper(beneficiaryName: string): string {
  return `Commande pour ${beneficiaryName}. Pas de paiement par carte ici. L’adhérent pourra payer depuis son espace, ou régler au club par chèque ou espèces.`;
}

export const EQUIPMENT_PAY_CARD_LABEL = "Payer par carte";
export const EQUIPMENT_PAY_OTHER_LABEL = "Régler par un autre moyen";
export const EQUIPMENT_SAVE_MEMBER_ORDER_LABEL = "Enregistrer la commande";

export const EQUIPMENT_CHECKOUT_CANCELLED_COPY =
  "Le paiement par carte a été interrompu. Vous pouvez réessayer, ou régler au club par un autre moyen.";

export const EQUIPMENT_CHECKOUT_HANDOFF_TITLE = "Paiement par carte";
export const EQUIPMENT_CHECKOUT_HANDOFF_SUBTITLE =
  "Ouverture du paiement sécurisé. Gardez cette page ouverte.";

export function equipmentUnpaidOrderCopy(params: {
  order: EquipmentOrder;
  canPayByCard: boolean;
}): string {
  if (!params.canPayByCard && staffPlacedOrderForMember(params.order)) {
    return `Commande enregistrée pour ${params.order.beneficiaryName}. À régler par l’adhérent ou au club.`;
  }
  return "Vous pouvez payer par carte, ou régler au club par chèque ou espèces.";
}

export function equipmentOrderConfirmationPayLine(params: {
  order: EquipmentOrder;
  orderUrl: string;
}): string {
  const link = `<a href="${escapeHtml(params.orderUrl)}">votre commande TeamUp</a>`;
  if (params.order.paymentMode === "pay_now") {
    return `Le paiement par carte se fait depuis ${link}. La facture et le reçu vous seront envoyés ensuite.`;
  }
  if (staffPlacedOrderForMember(params.order)) {
    return `Vous pouvez payer par carte depuis ${link}, ou régler au club par chèque ou espèces.`;
  }
  return `Réglez au club par chèque ou espèces. Vous pouvez aussi payer par carte depuis ${link}.`;
}
