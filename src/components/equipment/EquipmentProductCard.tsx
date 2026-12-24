"use client";

import Link from "next/link";
import { Box, Card, CardActionArea, Chip, Stack, Typography } from "@mui/material";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import type { EquipmentPublicProduct } from "@/lib/equipment/types";
import { EquipmentProductVisual } from "./EquipmentProductVisual";

export function EquipmentProductCard({
  product,
}: {
  product: EquipmentPublicProduct;
}) {
  const variantCount = product.variants.length;
  const priceLabel =
    product.priceCents != null
      ? formatCentsAsEuros(product.priceCents)
      : "Prix à confirmer";

  return (
    <Card
      variant="outlined"
      sx={{
        height: "100%",
        overflow: "hidden",
        transition: "border-color 120ms ease, box-shadow 120ms ease",
        "&:hover": {
          borderColor: "primary.main",
          boxShadow: "0 0 0 1px rgba(40,48,109,0.16)",
        },
      }}
    >
      <CardActionArea
        component={Link}
        href={`/club/materiel/${product.id}`}
        sx={{ height: "100%", alignItems: "stretch" }}
      >
        <Box
          sx={{
            position: "relative",
            bgcolor: "background.paper",
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <EquipmentProductVisual
            category={product.category}
            categoryLabel={product.categoryLabel}
            imageUrl={product.imageUrl}
            name={product.name}
            size="card"
          />
          {product.tracksStock ? (
            <Chip
              size="small"
              label={product.inStock ? "En stock" : "À commander"}
              color={product.inStock ? "success" : "default"}
              variant={product.inStock ? "filled" : "outlined"}
              sx={{
                position: "absolute",
                top: 10,
                left: 10,
                bgcolor: product.inStock ? undefined : "background.paper",
              }}
            />
          ) : (
            <Chip
              size="small"
              label="Prestation"
              variant="outlined"
              sx={{
                position: "absolute",
                top: 10,
                left: 10,
                bgcolor: "background.paper",
              }}
            />
          )}
        </Box>
        <Stack spacing={0.75} sx={{ p: { xs: 1.25, sm: 1.75 } }}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase" }}
          >
            {product.categoryLabel}
            {variantCount > 1 ? ` · ${variantCount} choix` : ""}
          </Typography>
          <Typography
            fontWeight={700}
            sx={{
              wordBreak: "break-word",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              minHeight: { xs: 44, sm: 48 },
              lineHeight: 1.3,
            }}
          >
            {product.name}
          </Typography>
          <Stack spacing={0.15} sx={{ mt: "auto" }}>
            <Typography
              color="primary"
              fontWeight={800}
              sx={{ fontSize: { xs: "1.05rem", sm: "1.15rem" }, lineHeight: 1.2 }}
            >
              {priceLabel}
            </Typography>
            {product.priceCents != null ? (
              <Typography variant="caption" color="text.secondary">
                Tarif club
              </Typography>
            ) : null}
          </Stack>
        </Stack>
      </CardActionArea>
    </Card>
  );
}
