"use client";

import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

type Props = {
  title: string;
  description?: string;
  children: ReactNode;
};

/** Section visuelle pour structurer le formulaire de note de frais. */
export function ExpenseClaimFormSection({
  title,
  description,
  children,
}: Props) {
  return (
    <Box
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 2.5,
        px: { xs: 1.75, sm: 2.25 },
        py: { xs: 1.75, sm: 2.25 },
        bgcolor: "background.paper",
      }}
    >
      <Stack spacing={0.5} sx={{ mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        {description ? (
          <Typography variant="body2" color="text.secondary">
            {description}
          </Typography>
        ) : null}
      </Stack>
      <Stack spacing={2}>{children}</Stack>
    </Box>
  );
}
