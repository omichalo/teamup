"use client";

import type { ReactNode } from "react";
import { Box, Stack, Typography } from "@mui/material";
import LocalOfferOutlined from "@mui/icons-material/LocalOfferOutlined";
import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import { FilterCard } from "@/components/ui";

const ITEMS: Array<{ icon: ReactNode; title: string; detail: string }> = [
  {
    icon: <LocalOfferOutlined fontSize="small" />,
    title: "Tarif club",
    detail: "Le prix adhérent, affiché dès le catalogue.",
  },
  {
    icon: <StorefrontOutlined fontSize="small" />,
    title: "Retrait au gymnase",
    detail: "Vous venez le chercher dès que la commande est prête.",
  },
  {
    icon: <PaymentsOutlined fontSize="small" />,
    title: "Paiement souple",
    detail: "Carte en ligne, ou chèque et espèces au club.",
  },
];

export function EquipmentShopTrust() {
  return (
    <FilterCard marginBottom={0} cardContentSx={{ py: 1.75 }}>
      <Box
        sx={{
          display: "grid",
          gap: { xs: 1.5, sm: 2 },
          gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" },
        }}
      >
        {ITEMS.map((item) => (
          <Stack key={item.title} direction="row" spacing={1.25} alignItems="flex-start">
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 1.5,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: "rgba(40,48,109,0.08)",
                color: "primary.main",
                flexShrink: 0,
              }}
              aria-hidden
            >
              {item.icon}
            </Box>
            <Stack spacing={0.15} sx={{ minWidth: 0 }}>
              <Typography fontWeight={700} color="primary" sx={{ lineHeight: 1.3 }}>
                {item.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {item.detail}
              </Typography>
            </Stack>
          </Stack>
        ))}
      </Box>
    </FilterCard>
  );
}
