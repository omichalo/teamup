"use client";

import Chip from "@mui/material/Chip";
import { expenseAdvanceStatusLabel } from "@/lib/expenses/advances/status";
import type { ExpenseAdvanceStatus } from "@/lib/expenses/advances/types";

const COLOR: Record<
  ExpenseAdvanceStatus,
  "default" | "info" | "success" | "warning" | "error"
> = {
  requested: "info",
  approved: "warning",
  rejected: "error",
  paid: "success",
  due: "warning",
  settled: "default",
};

export function ExpenseAdvanceStatusChip({
  status,
}: {
  status: ExpenseAdvanceStatus;
}) {
  return (
    <Chip
      size="small"
      label={expenseAdvanceStatusLabel(status)}
      color={COLOR[status]}
      variant={status === "paid" || status === "settled" ? "filled" : "outlined"}
    />
  );
}
