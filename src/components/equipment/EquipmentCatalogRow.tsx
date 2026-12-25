"use client";

import {
  Box,
  Button,
  Chip,
  FormControlLabel,
  Paper,
  Stack,
  Switch,
  Typography,
} from "@mui/material";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { strikethroughPublicPriceCents } from "@/lib/equipment/public-price";
import {
  equipmentStockChipColor,
  equipmentStockChipLabel,
  summarizeEquipmentStock,
} from "@/lib/equipment/availability";
import { equipmentPartnerLabel } from "@/lib/equipment/partners";
import type { EquipmentPublicProduct } from "@/lib/equipment/types";
import { EquipmentProductVisual } from "./EquipmentProductVisual";

export function EquipmentCatalogRow({
  product,
  onToggleActive,
  onEdit,
}: {
  product: EquipmentPublicProduct;
  onToggleActive: (active: boolean) => Promise<void>;
  onEdit: () => void;
}) {
  const priced = product.priceCents != null;
  const visible = product.active && priced;
  const stock = summarizeEquipmentStock(product);
  const stockLabel = equipmentStockChipLabel(stock);
  const struckPublic = strikethroughPublicPriceCents(
    product.priceCents,
    product.publicPriceCents
  );
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 1.5,
        transition: "border-color 120ms ease, box-shadow 120ms ease",
        "&:hover": {
          borderColor: "primary.main",
          boxShadow: "0 0 0 1px rgba(40,48,109,0.16)",
        },
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        alignItems={{ sm: "center" }}
        justifyContent="space-between"
      >
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
          <Box
            sx={{
              width: 72,
              height: 72,
              borderRadius: 1.5,
              overflow: "hidden",
              flexShrink: 0,
              border: 1,
              borderColor: "divider",
              bgcolor: "background.paper",
            }}
          >
            <EquipmentProductVisual
              category={product.category}
              categoryLabel={product.categoryLabel}
              imageUrl={product.imageUrl}
              name={product.name}
              size="thumb"
              height={72}
            />
          </Box>
          <Stack spacing={0.5} sx={{ minWidth: 0 }}>
            <Typography fontWeight={700} sx={{ wordBreak: "break-word" }}>
              {product.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {product.categoryLabel} ·{" "}
              {product.priceCents != null
                ? formatCentsAsEuros(product.priceCents)
                : "Prix à confirmer"}
              {struckPublic != null
                ? ` · public ${formatCentsAsEuros(struckPublic)}`
                : ""}
              {product.partner?.sku ? ` · Réf. ${product.partner.sku}` : ""}
              {product.partner
                ? ` · ${equipmentPartnerLabel(product.partner.id)}`
                : " · Sans partenaire"}
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              <Chip
                size="small"
                color={visible ? "success" : "default"}
                variant={visible ? "filled" : "outlined"}
                label={visible ? "En boutique" : "Masqué"}
              />
              {!priced ? (
                <Chip
                  size="small"
                  color="warning"
                  label="Sans prix club"
                  onClick={onEdit}
                />
              ) : null}
              {!product.imageUrl ? (
                <Chip size="small" variant="outlined" label="Sans photo" />
              ) : null}
              {stockLabel ? (
                <Chip
                  size="small"
                  color={equipmentStockChipColor(stock)}
                  variant={stock.kind === "to_order" ? "outlined" : "filled"}
                  label={stockLabel}
                />
              ) : null}
            </Stack>
          </Stack>
        </Stack>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          alignItems={{ sm: "center" }}
        >
          <FormControlLabel
            control={
              <Switch
                checked={product.active}
                onChange={(_event, checked) => {
                  void onToggleActive(checked);
                }}
              />
            }
            label="Actif"
          />
          <Button
            variant="contained"
            onClick={onEdit}
            sx={{ minHeight: 44, width: { xs: "100%", sm: "auto" } }}
          >
            Modifier
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
}
