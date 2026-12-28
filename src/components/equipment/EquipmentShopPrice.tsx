"use client";

import { Box, Stack, Typography } from "@mui/material";
import { visuallyHidden } from "@mui/utils";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import {
  clubSavingsCents,
  strikethroughPublicPriceCents,
} from "@/lib/equipment/public-price";

export function EquipmentShopPrice({
  priceCents,
  publicPriceCents,
  size = "card",
  quantity = 1,
}: {
  priceCents: number | null;
  publicPriceCents: number | null;
  size?: "card" | "detail" | "line";
  quantity?: number;
}) {
  const qty = quantity > 0 ? quantity : 1;
  const unitClub = priceCents;
  const struckUnit = strikethroughPublicPriceCents(
    priceCents,
    publicPriceCents
  );
  const savingsUnit = clubSavingsCents(priceCents, publicPriceCents);
  const clubCents = unitClub != null ? unitClub * qty : null;
  const struckCents = struckUnit != null ? struckUnit * qty : null;
  const savingsCents = savingsUnit != null ? savingsUnit * qty : null;
  const clubLabel =
    clubCents != null ? formatCentsAsEuros(clubCents) : "Prix à confirmer";

  if (size === "card") {
    return (
      <Stack
        direction="row"
        spacing={1}
        alignItems="baseline"
        useFlexGap
        flexWrap="wrap"
      >
        <Typography
          sx={{
            fontSize: { xs: 15, md: 16 },
            fontWeight: 800,
            lineHeight: 1.2,
            color: clubCents != null ? "primary.main" : "text.secondary",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {clubCents != null ? (
            <Box component="span" style={visuallyHidden}>
              Tarif club{" "}
            </Box>
          ) : null}
          {clubLabel}
        </Typography>
        {struckCents != null ? (
          <Typography
            sx={{
              fontSize: 13,
              fontWeight: 500,
              color: "text.secondary",
              textDecoration: "line-through",
            }}
          >
            <Box component="span" style={visuallyHidden}>
              Prix public{" "}
            </Box>
            {formatCentsAsEuros(struckCents)}
          </Typography>
        ) : null}
      </Stack>
    );
  }

  return (
    <Stack spacing={0.15}>
      {struckCents != null ? (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ lineHeight: 1.2 }}
        >
          Prix public{" "}
          <Box component="s" sx={{ textDecoration: "line-through" }}>
            {formatCentsAsEuros(struckCents)}
          </Box>
        </Typography>
      ) : null}
      <Typography
        color="primary"
        fontWeight={800}
        sx={{
          fontSize: size === "line" ? "1rem" : undefined,
          lineHeight: 1.2,
        }}
        {...(size === "detail" ? { variant: "h4" as const } : {})}
      >
        {clubLabel}
      </Typography>
      {savingsCents != null ? (
        <Typography variant="caption" color="secondary.dark" fontWeight={700}>
          Vous économisez {formatCentsAsEuros(savingsCents)}
        </Typography>
      ) : null}
    </Stack>
  );
}
