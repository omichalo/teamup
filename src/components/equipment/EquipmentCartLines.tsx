"use client";

import Link from "next/link";
import { Box, Button, Card, Stack, Typography } from "@mui/material";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import type { EquipmentPublicProduct } from "@/lib/equipment/types";
import { EquipmentProductVisual } from "./EquipmentProductVisual";
import { EquipmentQtyStepper } from "./EquipmentQtyStepper";
import { EquipmentShopPrice } from "./EquipmentShopPrice";

export type EquipmentCartLineView = {
  productId: string;
  variantId: string;
  quantity: number;
  name: string;
  variantLabel: string;
  unitPriceCents: number;
  product: EquipmentPublicProduct | undefined;
};

export function EquipmentCartLines({
  lines,
  onQuantity,
  compact = false,
}: {
  lines: EquipmentCartLineView[];
  onQuantity: (productId: string, variantId: string, quantity: number) => void;
  compact?: boolean;
}) {
  return (
    <Stack spacing={1.5}>
      {lines.map((line) => (
        <Card
          key={`${line.productId}-${line.variantId}`}
          variant="outlined"
          sx={{
            transition: "border-color 120ms ease, box-shadow 120ms ease",
            "&:hover": {
              borderColor: "primary.main",
              boxShadow: "0 0 0 1px rgba(40,48,109,0.16)",
            },
          }}
        >
          <Stack
            direction={compact ? "column" : { xs: "column", sm: "row" }}
            spacing={1.5}
            alignItems={compact ? "stretch" : { sm: "center" }}
            sx={{ p: 1.75 }}
          >
            <Stack direction="row" spacing={1.5} sx={{ flex: 1, minWidth: 0 }}>
              <Box
                component={Link}
                href={`/club/materiel/${line.productId}`}
                aria-label={`Voir ${line.name}`}
                sx={{
                  width: 80,
                  height: 80,
                  flexShrink: 0,
                  overflow: "hidden",
                  borderRadius: 1.5,
                  border: 1,
                  borderColor: "divider",
                  bgcolor: "background.paper",
                }}
              >
                <EquipmentProductVisual
                  category={line.product?.category ?? "accessoires"}
                  {...(line.product?.categoryLabel
                    ? { categoryLabel: line.product.categoryLabel }
                    : {})}
                  imageUrl={line.product?.imageUrl ?? null}
                  name={line.name}
                  size="thumb"
                  height={80}
                />
              </Box>
              <Stack sx={{ minWidth: 0 }} spacing={0.25}>
                <Typography
                  component={Link}
                  href={`/club/materiel/${line.productId}`}
                  fontWeight={700}
                  sx={{
                    wordBreak: "break-word",
                    color: "text.primary",
                    textDecoration: "none",
                    "&:hover": { color: "primary.main" },
                  }}
                >
                  {line.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {line.variantLabel}
                </Typography>
                <EquipmentShopPrice
                  priceCents={line.unitPriceCents}
                  publicPriceCents={line.product?.publicPriceCents ?? null}
                  quantity={line.quantity}
                  size="line"
                />
                {line.quantity > 1 ? (
                  <Typography variant="body2" color="text.secondary">
                    {formatCentsAsEuros(line.unitPriceCents)} l’unité
                  </Typography>
                ) : null}
              </Stack>
            </Stack>
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              justifyContent={{ xs: "space-between", sm: "flex-end" }}
            >
              <EquipmentQtyStepper
                value={line.quantity}
                min={1}
                onChange={(next) =>
                  onQuantity(line.productId, line.variantId, next)
                }
              />
              <Button
                color="warning"
                onClick={() => onQuantity(line.productId, line.variantId, 0)}
                sx={{ minHeight: 44 }}
              >
                Retirer
              </Button>
            </Stack>
          </Stack>
        </Card>
      ))}
    </Stack>
  );
}
