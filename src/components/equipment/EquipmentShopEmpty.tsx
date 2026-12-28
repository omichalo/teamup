"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Box, Button, Stack, Typography } from "@mui/material";
import { SectionCard } from "@/components/ui";

export function EquipmentShopEmpty({
  icon,
  title,
  detail,
  actionLabel = "Voir la boutique",
  href = "/club/materiel",
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  actionLabel?: string;
  href?: string;
}) {
  return (
    <SectionCard padding="compact">
      <Stack spacing={2} alignItems={{ xs: "stretch", sm: "flex-start" }}>
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "rgba(40,48,109,0.08)",
            color: "primary.main",
          }}
          aria-hidden
        >
          {icon}
        </Box>
        <Stack spacing={0.5}>
          <Typography variant="h6" color="primary">
            {title}
          </Typography>
          <Typography color="text.secondary">{detail}</Typography>
        </Stack>
        <Button
          component={Link}
          href={href}
          variant="contained"
          sx={{ minHeight: 48, width: { xs: "100%", sm: "auto" } }}
        >
          {actionLabel}
        </Button>
      </Stack>
    </SectionCard>
  );
}
