"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Chip,
  Stack,
  Typography,
} from "@mui/material";
import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import { SectionCard } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import type { EquipmentPublicProduct } from "@/lib/equipment/types";
import { formatVariantLabel } from "@/lib/equipment/variants";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import { fetchEquipmentProduct } from "./equipment-api";
import { EquipmentProductDetailBodySkeleton } from "./EquipmentRouteSkeletons";
import { EquipmentProductGallery } from "./EquipmentProductGallery";
import { EquipmentShopPrice } from "./EquipmentShopPrice";
import { EquipmentQtyStepper } from "./EquipmentQtyStepper";
import { EquipmentShopChrome } from "./EquipmentShopChrome";
import { useEquipmentReleaseMode } from "./EquipmentReleaseModeProvider";
import { useEquipmentCart } from "./use-equipment-cart";

export function EquipmentProductDetail({ productId }: { productId: string }) {
  const router = useRouter();
  const { loading: authLoading } = useAuth();
  const salesOpen = useEquipmentReleaseMode() === "open";
  const canAddToCart = salesOpen && !authLoading;
  const [product, setProduct] = useState<EquipmentPublicProduct | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [variantId, setVariantId] = useState<string>("");
  const [qty, setQty] = useState(1);
  const { addItem } = useEquipmentCart();

  useEffect(() => {
    let cancelled = false;
    fetchEquipmentProduct(productId)
      .then((next) => {
        if (cancelled) return;
        setProduct(next);
        const firstAvailable = next.variants.find(
          (item) => (next.stockByVariant[item.id] ?? 0) > 0
        );
        setVariantId(firstAvailable?.id ?? next.variants[0]?.id ?? "");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = requestErrorMessage(err, "Article introuvable");
        if (message) setError(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  useEffect(() => {
    if (!product?.name) return;
    document.title = `${product.name} — Team Up`;
  }, [product?.name]);

  const sellable = product?.stockByVariant[variantId] ?? 0;
  const variant = useMemo(
    () => product?.variants.find((item) => item.id === variantId),
    [product, variantId]
  );
  const showVariantPicker = (product?.variants.length ?? 0) > 1;
  const pickupHint = !product
    ? ""
    : !product.tracksStock
      ? "Le club réalise cette prestation. Vous la réglez avec votre commande."
      : sellable > 0
        ? "Retrait au gymnase choisi lors de la commande, dès qu’elle est prête."
        : "Le club le prépare dès que possible. Vous serez prévenu pour le retrait.";

  return (
    <EquipmentShopChrome
      title={product?.name ?? "Article"}
      subtitle={
        product
          ? `${product.categoryLabel} · tarif club`
          : "Choisissez la variante, puis ajoutez l’article au panier."
      }
      backHref="/club/materiel"
      backLabel="Boutique"
    >
      {error ? <Alert severity="error">{error}</Alert> : null}
      {loading ? <EquipmentProductDetailBodySkeleton /> : null}
      {product ? (
        <Box
          sx={{
            display: "grid",
            gap: { xs: 2, md: 3 },
            gridTemplateColumns: {
              xs: "1fr",
              sm: "minmax(0, 1.1fr) minmax(0, 0.9fr)",
            },
            alignItems: "start",
          }}
        >
          <EquipmentProductGallery product={product} />
          <SectionCard
            padding="compact"
            sx={{ position: { md: "sticky" }, top: { md: 16 } }}
          >
            <Stack spacing={2}>
              <Stack spacing={0.35}>
                <Typography
                  variant="overline"
                  sx={{ color: "secondary.dark", letterSpacing: "0.14em" }}
                >
                  Tarif club
                </Typography>
                <EquipmentShopPrice
                  priceCents={product.priceCents}
                  publicPriceCents={product.publicPriceCents}
                  size="detail"
                />
                {product.partner?.sku ? (
                  <Typography variant="caption" color="text.secondary">
                    Réf. {product.partner.sku}
                  </Typography>
                ) : null}
              </Stack>
              {product.description ? (
                <Typography color="text.secondary">{product.description}</Typography>
              ) : null}
              {showVariantPicker ? (
                <Stack spacing={1}>
                  <Typography variant="subtitle2">Choisir une variante</Typography>
                  <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                    {product.variants.map((item) => (
                      <Chip
                        key={item.id}
                        label={formatVariantLabel(item)}
                        color={item.id === variantId ? "primary" : "default"}
                        onClick={() => setVariantId(item.id)}
                        sx={{ minHeight: 44 }}
                      />
                    ))}
                  </Stack>
                </Stack>
              ) : null}
              {product.tracksStock ? (
                <Chip
                  size="small"
                  color={sellable > 0 ? "success" : "default"}
                  variant={sellable > 0 ? "filled" : "outlined"}
                  label={sellable > 0 ? "En stock" : "À commander"}
                  sx={{ alignSelf: "flex-start" }}
                />
              ) : (
                <Chip
                  size="small"
                  variant="outlined"
                  label="Prestation du club"
                  sx={{ alignSelf: "flex-start" }}
                />
              )}
              <Stack spacing={1}>
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <StorefrontOutlined
                    fontSize="small"
                    sx={{ color: "primary.main", mt: 0.25 }}
                  />
                  <Typography color="text.secondary">{pickupHint}</Typography>
                </Stack>
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <PaymentsOutlined
                    fontSize="small"
                    sx={{ color: "primary.main", mt: 0.25 }}
                  />
                  <Typography color="text.secondary">
                    Paiement par carte, ou règlement au club par chèque ou espèces.
                  </Typography>
                </Stack>
              </Stack>
              {salesOpen ? <Box
                sx={{
                  position: { xs: "sticky", md: "static" },
                  bottom: 0,
                  bgcolor: "background.paper",
                  pt: 1,
                }}
              >
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1.5}
                  alignItems={{ sm: "center" }}
                >
                  <EquipmentQtyStepper value={qty} onChange={setQty} />
                  <Button
                    variant="contained"
                    size="large"
                    disabled={
                      !variant || product.priceCents == null || !canAddToCart
                    }
                    onClick={() => {
                      if (!variant || !canAddToCart) return;
                      addItem({
                        productId: product.id,
                        variantId: variant.id,
                        quantity: qty,
                      });
                      router.push("/club/materiel/panier");
                    }}
                    sx={{
                      minHeight: 48,
                      width: { xs: "100%", sm: "auto" },
                      flex: { sm: 1 },
                    }}
                  >
                    Ajouter au panier
                  </Button>
                </Stack>
              </Box> : null}
            </Stack>
          </SectionCard>
        </Box>
      ) : null}
    </EquipmentShopChrome>
  );
}
