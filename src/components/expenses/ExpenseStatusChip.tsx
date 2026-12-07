"use client";

import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import { expenseStatusLabel } from "@/lib/expenses/status";
import type { ExpenseStatus } from "@/lib/expenses/types";

const COLOR: Record<
  ExpenseStatus,
  "default" | "info" | "success" | "warning" | "error"
> = {
  draft: "default",
  submitted: "info",
  approved: "success",
  rejected: "error",
  reimbursed: "success",
};

type Props = {
  status: ExpenseStatus;
  /** Note resoumise après un refus. */
  resubmitted?: boolean;
};

export function ExpenseStatusChip({ status, resubmitted = false }: Props) {
  return (
    <Stack direction="row" spacing={0.75} alignItems="center" useFlexGap flexWrap="wrap">
      <Chip
        size="small"
        label={expenseStatusLabel(status)}
        color={COLOR[status]}
        variant={status === "reimbursed" ? "filled" : "outlined"}
      />
      {resubmitted && status === "submitted" ? (
        <Chip size="small" label="Corrigée" color="warning" variant="outlined" />
      ) : null}
    </Stack>
  );
}
