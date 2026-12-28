"use client";

import { Chip } from "@mui/material";
import { EQUIPMENT_ORDER_STATUS_LABELS } from "@/lib/equipment/order-status";
import type { EquipmentOrderStatus } from "@/lib/equipment/types";

const STATUS_COLOR: Record<
  EquipmentOrderStatus,
  "default" | "info" | "warning" | "success"
> = {
  submitted: "info",
  preparing: "warning",
  ready: "success",
  delivered: "default",
  cancelled: "default",
};

export function EquipmentOrderStatusChip({
  status,
}: {
  status: EquipmentOrderStatus;
}) {
  return (
    <Chip
      size="small"
      color={STATUS_COLOR[status]}
      variant={status === "delivered" || status === "cancelled" ? "outlined" : "filled"}
      label={EQUIPMENT_ORDER_STATUS_LABELS[status]}
    />
  );
}
