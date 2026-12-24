import type { UserRole } from "@/lib/auth/roles";
import { canOrderEquipmentForMember } from "./access";
import type { EquipmentOrder } from "./types";

type CardCheckoutOrder = Pick<
  EquipmentOrder,
  "beneficiaryRegistrationId" | "beneficiaryUid" | "placedByUid" | "placedByRole"
>;

/** Staff (admin, secrétaire, coach) prépare la commande d’un autre adhérent. */
export function isStaffOrderForMember(params: {
  role: UserRole | string;
  registrationId?: string | null;
}): boolean {
  return (
    canOrderEquipmentForMember(params.role as UserRole) &&
    Boolean(params.registrationId)
  );
}

export function staffPlacedOrderForMember(order: CardCheckoutOrder): boolean {
  return isStaffOrderForMember({
    role: order.placedByRole,
    registrationId: order.beneficiaryRegistrationId,
  });
}

/**
 * La carte en ligne est possible pour soi, ou pour un parent qui commande
 * pour un proche. Un staff qui agit pour un autre adhérent ne lance pas Stripe.
 */
export function canStartEquipmentCardCheckout(params: {
  role: UserRole;
  uid: string;
  order: CardCheckoutOrder;
}): boolean {
  if (params.order.beneficiaryUid && params.order.beneficiaryUid === params.uid) {
    return true;
  }
  if (
    !params.order.beneficiaryRegistrationId &&
    params.order.placedByUid === params.uid
  ) {
    return true;
  }
  if (
    params.order.placedByUid === params.uid &&
    !canOrderEquipmentForMember(params.role)
  ) {
    return true;
  }
  return false;
}
