"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Alert, Box, Button, Divider, Stack, Typography } from "@mui/material";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import { SectionCard } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { clubSavingsCents } from "@/lib/equipment/public-price";
import type { EquipmentPublicProduct } from "@/lib/equipment/types";
import { formatVariantLabel } from "@/lib/equipment/variants";
import { fetchEquipmentProducts } from "./equipment-api";
import { EquipmentCartBodySkeleton } from "./EquipmentRouteSkeletons";
import { EquipmentCartGuestCheckout } from "./EquipmentCartGuestCheckout";
import { EquipmentCartLines } from "./EquipmentCartLines";
import { EquipmentShopChrome } from "./EquipmentShopChrome";
import { EquipmentShopEmpty } from "./EquipmentShopEmpty";
import { useEquipmentCart } from "./use-equipment-cart";

export function EquipmentCartClient() {
  const { user, loading: authLoading } = useAuth();
  const guestCheckout = !authLoading && !user;
  const { items, setQuantity } = useEquipmentCart();
  const [products, setProducts] = useState<EquipmentPublicProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEquipmentProducts()
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  const lines = useMemo(
    () =>
      items.map((item) => {
        const product = products.find((entry) => entry.id === item.productId);
        const variant = product?.variants.find(
          (entry) => entry.id === item.variantId
        );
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
    <EquipmentShopChrome
      title="Panier"
      subtitle="Vérifiez vos articles, puis passez commande."
      backHref="/club/materiel"
      backLabel="Boutique"
    >
      {loading ? <EquipmentCartBodySkeleton /> : null}
      {!loading && lines.length === 0 ? (
        <EquipmentShopEmpty
          icon={<ShoppingBagOutlined />}
          title="Votre panier est vide"
          detail="Parcourez la boutique pour ajouter du matériel au tarif club."
        />
      ) : null}
      {!loading && lines.length > 0 ? (
        <Box
          sx={{
            display: "grid",
            gap: 2,
            gridTemplateColumns: {
              xs: "1fr",
              md: "minmax(0, 1.4fr) minmax(280px, 0.8fr)",
            },
            alignItems: "start",
          }}
        >
          <EquipmentCartLines lines={lines} onQuantity={setQuantity} />
          <Box sx={{ position: { md: "sticky" }, top: { md: 16 } }}>
            <SectionCard padding="compact" title="Votre commande">
              <Stack spacing={1.5}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography color="text.secondary">
                    {lines.length} article{lines.length > 1 ? "s" : ""}
                  </Typography>
                  <Typography fontWeight={700}>
                    {formatCentsAsEuros(total)}
                  </Typography>
                </Stack>
                <Divider />
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="baseline"
                >
                  <Typography fontWeight={700}>Total</Typography>
                  <Typography variant="h6" fontWeight={800} color="primary">
                    {formatCentsAsEuros(total)}
                  </Typography>
                </Stack>
                {savings > 0 ? (
                  <Typography
                    variant="body2"
                    color="secondary.dark"
                    fontWeight={700}
                  >
                    Vous économisez {formatCentsAsEuros(savings)}
                  </Typography>
                ) : null}
                {authLoading ? null : guestCheckout ? (
                  <EquipmentCartGuestCheckout />
                ) : (
                  <>
                    <Button
                      component={Link}
                      href="/club/materiel/commande"
                      variant="contained"
                      sx={{ minHeight: 48, width: "100%" }}
                    >
                      Commander
                    </Button>
                    <Alert severity="info">
                      La commande est réservée aux adhérents de la saison en
                      cours.
                    </Alert>
                  </>
                )}
              </Stack>
            </SectionCard>
          </Box>
        </Box>
      ) : null}
    </EquipmentShopChrome>
  );
}
