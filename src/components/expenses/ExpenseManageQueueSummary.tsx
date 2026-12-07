"use client";

import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ExpenseActionQueueSummary } from "@/lib/expenses/claim-presentation";
import { formatCentsAsEuros } from "@/lib/pricing/format";

type Props = {
  summary: ExpenseActionQueueSummary;
};

export function ExpenseManageQueueSummary({ summary }: Props) {
  const parts = [
    summary.toValidateCount > 0
      ? `${summary.toValidateCount} à valider · ${formatCentsAsEuros(summary.toValidateCents)}`
      : null,
    summary.toReimburseCount > 0
      ? `${summary.toReimburseCount} à rembourser · ${formatCentsAsEuros(summary.toReimburseCents)}`
      : null,
  ].filter(Boolean);

  if (parts.length === 0) {
    return null;
  }

  return (
    <Stack
      spacing={0.25}
      sx={{
        px: 1.5,
        py: 1.25,
        borderRadius: 2,
        bgcolor: (theme) =>
          theme.palette.mode === "light" ? "grey.50" : "action.hover",
        border: 1,
        borderColor: "divider",
      }}
    >
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {parts.join(" · ")}
      </Typography>
    </Stack>
  );
}
