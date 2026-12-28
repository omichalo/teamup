"use client";

import { LinearProgress, Stack, Typography } from "@mui/material";
import {
  EQUIPMENT_CHECKOUT_HANDOFF_SUBTITLE,
  EQUIPMENT_CHECKOUT_HANDOFF_TITLE,
} from "@/lib/equipment/payment-copy";
import { EquipmentOrderDetailBodySkeleton } from "./EquipmentRouteSkeletons";
import { EquipmentShopChrome } from "./EquipmentShopChrome";

export function EquipmentCheckoutHandoff() {
  return (
    <EquipmentShopChrome
      title={EQUIPMENT_CHECKOUT_HANDOFF_TITLE}
      subtitle={EQUIPMENT_CHECKOUT_HANDOFF_SUBTITLE}
      showBeneficiaryPicker={false}
    >
      <Stack spacing={2} aria-busy="true" aria-live="polite">
        <LinearProgress aria-label="Ouverture du paiement" />
        <Typography color="text.secondary">
          Vous allez être redirigé vers le paiement par carte.
        </Typography>
        <EquipmentOrderDetailBodySkeleton />
      </Stack>
    </EquipmentShopChrome>
  );
}
