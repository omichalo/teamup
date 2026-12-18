"use client";

import Chip from "@mui/material/Chip";
import {
  CAMP_STAGE_STATUS_LABELS,
  type CampStageStatus,
} from "@/lib/camps/constants";

type Props = {
  status: CampStageStatus;
  size?: "small" | "medium";
};

function statusColor(
  status: CampStageStatus
): "success" | "warning" | "default" {
  if (status === "open") return "success";
  if (status === "draft") return "warning";
  return "default";
}

export function CampStatusChip({ status, size = "small" }: Props) {
  return (
    <Chip
      size={size}
      label={CAMP_STAGE_STATUS_LABELS[status]}
      color={statusColor(status)}
      variant={status === "closed" ? "outlined" : "filled"}
      sx={{ fontWeight: 600 }}
    />
  );
}
