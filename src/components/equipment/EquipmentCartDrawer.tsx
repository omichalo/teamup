"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import Close from "@mui/icons-material/Close";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { clubSavingsCents } from "@/lib/equipment/public-price";
import type { EquipmentPublicProduct } from "@/lib/equipment/types";
import { formatVariantLabel } from "@/lib/equipment/variants";
import { fetchEquipmentProducts } from "./equipment-api";
import { EquipmentCartLines } from "./EquipmentCartLines";
import { useEquipmentCart } from "./use-equipment-cart";

export function EquipmentCartDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { items, setQuantity, count } = useEquipmentCart();
  const [products, setProducts] = useState<EquipmentPublicProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open) return;
    if (products.length === 0) setLoading(true);
    fetchEquipmentProducts()
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [open, products.length]);

  const lines = useMemo(
    () =>
      items.map((item) => {
        const product = products.find((entry) => entry.id === item.productId);
        const variant = product?.variants.find((entry) => entry.id === item.variantId);
        return {
          ...item,
          product,
          name: product?.name ?? "Article",
          variantLabel: variant ? formatVariantLabel(variant) : item.variantId,
          unitPriceCents: product?.priceCents ?? 0,
        };
      }),
    [items, products]
  );
  const total = lines.reduce(
    (sum, line) => sum + line.unitPriceCents * line.quantity,
    0
  );
  const savings = lines.reduce((sum, line) => {
    const unit = clubSavingsCents(
      line.unitPriceCents,
      line.product?.publicPriceCents ?? null
    );
    return sum + (unit ?? 0) * line.quantity;
  }, 0);

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: { width: { xs: "100vw", sm: 420 }, maxWidth: 440 },
      }}
    >
      <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ px: 2, py: 1.5 }}
        >
          <Stack spacing={0.15}>
            <Typography variant="h6" color="primary">
              Votre panier
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {count > 0
                ? `${count} article${count > 1 ? "s" : ""}`
                : "Aucun article pour le moment"}
            </Typography>
          </Stack>
          <IconButton aria-label="Fermer le panier" onClick={onClose}>
            <Close />
          </IconButton>
        </Stack>
        <Divider />
        <Box sx={{ flex: 1, overflow: "auto", p: 2 }}>
          {loading ? (
            <Stack spacing={1.5} aria-busy="true">
              {Array.from({ length: 2 }, (_, index) => (
                <Stack key={index} direction="row" spacing={1.5}>
                  <Skeleton variant="rounded" width={80} height={80} />
                  <Stack spacing={0.75} sx={{ flex: 1 }}>
                    <Skeleton width="70%" />
                    <Skeleton width="40%" />
                    <Skeleton width="30%" />
                  </Stack>
                </Stack>
              ))}
            </Stack>
          ) : null}
          {!loading && lines.length === 0 ? (
            <Stack spacing={2} alignItems="flex-start">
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
                <ShoppingBagOutlined />
              </Box>
              <Typography color="text.secondary">
                Votre panier est vide. Ajoutez un article depuis la boutique.
              </Typography>
              <Button
                component={Link}
                href="/club/materiel"
                variant="outlined"
                fullWidth
                onClick={onClose}
                sx={{ minHeight: 44 }}
              >
                Voir la boutique
              </Button>
            </Stack>
          ) : null}
          {!loading && lines.length > 0 ? (
            <EquipmentCartLines
              lines={lines}
              onQuantity={setQuantity}
              compact
            />
          ) : null}
        </Box>
        {!loading && lines.length > 0 ? (
          <>
            <Divider />
            <Stack spacing={1.25} sx={{ p: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                <Typography color="text.secondary">Total</Typography>
                <Typography variant="h6" fontWeight={800} color="primary">
                  {formatCentsAsEuros(total)}
                </Typography>
              </Stack>
              {savings > 0 ? (
                <Typography variant="body2" color="secondary.dark" fontWeight={700}>
                  Vous économisez {formatCentsAsEuros(savings)}
                </Typography>
              ) : null}
              <Button
                component={Link}
                href="/club/materiel/panier"
                variant="contained"
                fullWidth
                onClick={onClose}
                sx={{ minHeight: 48 }}
              >
                Commander
              </Button>
            </Stack>
          </>
        ) : null}
      </Box>
    </Drawer>
  );
}
