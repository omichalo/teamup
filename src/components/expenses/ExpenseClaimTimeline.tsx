"use client";

import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ExpenseClaim } from "@/lib/expenses/types";
import { buildExpenseClaimTimeline } from "@/lib/expenses/claim-presentation";

type Props = {
  claim: ExpenseClaim;
};

export function ExpenseClaimTimeline({ claim }: Props) {
  const items = buildExpenseClaimTimeline(claim);
  if (items.length === 0) {
    return null;
  }

  return (
    <Stack spacing={1} aria-label="Historique de la note">
      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
        Historique
      </Typography>
      <Stack
        component="ol"
        spacing={0.75}
        sx={{ m: 0, pl: 2.25, listStyleType: "disc" }}
      >
        {items.map((item) => (
          <Typography
            key={item.id}
            component="li"
            variant="body2"
            color="text.secondary"
          >
            <strong>{item.at}</strong> — {item.title}
            {item.detail ? ` · ${item.detail}` : ""}
          </Typography>
        ))}
      </Stack>
    </Stack>
  );
}
