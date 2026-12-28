"use client";

import { Typography } from "@mui/material";
import type { EquipmentSupplierLine } from "@/lib/equipment/types";

export function EquipmentSupplierLines({
  lines,
}: {
  lines: EquipmentSupplierLine[];
}) {
  return (
    <>
      {lines.map((line) => {
        const received =
          line.receivedQty != null && line.receivedQty !== line.quantity
            ? ` · ${line.receivedQty} reçu${line.receivedQty > 1 ? "s" : ""}`
            : "";
        return (
          <Typography
            key={`${line.productId}-${line.variantId}`}
            variant="body2"
          >
            {line.quantity} × {line.name} · {line.variantLabel}
            {line.partnerSku ? ` · Réf. ${line.partnerSku}` : ""}
            {received}
          </Typography>
        );
      })}
    </>
  );
}
