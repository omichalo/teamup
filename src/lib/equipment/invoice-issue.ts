import type { EquipmentOrder } from "./types";

export function shouldAutoIssueEquipmentInvoice(order: EquipmentOrder): boolean {
  if (order.invoiceNumber) return false;
  if (order.status === "cancelled" || order.paymentStatus === "cancelled") {
    return false;
  }
  if (order.paymentStatus === "paid") return true;
  return order.status === "ready" || order.status === "delivered";
}
