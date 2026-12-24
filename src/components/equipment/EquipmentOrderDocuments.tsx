"use client";

import { Button, Stack } from "@mui/material";
import type { EquipmentOrder } from "@/lib/equipment/types";

const BUTTON_SX = { minHeight: 48, width: { xs: "100%", sm: "auto" } };

export function EquipmentOrderDocuments({ order }: { order: EquipmentOrder }) {
  return (
    <Stack spacing={1} alignItems={{ xs: "stretch", sm: "flex-start" }}>
      {order.invoiceNumber ? (
        <Button
          variant="outlined"
          href={`/api/club/equipment/orders/${order.id}/invoice`}
          sx={BUTTON_SX}
        >
          Télécharger la facture {order.invoiceNumber}
        </Button>
      ) : null}
      {order.receiptNumber ? (
        <Button
          variant="outlined"
          href={`/api/club/equipment/orders/${order.id}/receipt`}
          sx={BUTTON_SX}
        >
          Télécharger le reçu {order.receiptNumber}
        </Button>
      ) : null}
      {order.creditNoteNumber ? (
        <Button
          variant="outlined"
          href={`/api/club/equipment/orders/${order.id}/credit-note`}
          sx={BUTTON_SX}
        >
          Télécharger l’avoir {order.creditNoteNumber}
        </Button>
      ) : null}
    </Stack>
  );
}
