"use client";

import Link from "next/link";
import { Box, Stack, Typography } from "@mui/material";
import type { EquipmentPublicProduct } from "@/lib/equipment/types";
import {
  shopCartQuantityForProduct,
  shopCartQuantityLabel,
} from "@/lib/equipment/quick-add";
import {
  EquipmentProductVisual,
  SHOP_WALL_TILE_BG,
  SHOP_WALL_TILE_BG_HOVER,
  SHOP_WALL_TILE_BORDER,
} from "./EquipmentProductVisual";
import { EquipmentQuickAddButton } from "./EquipmentQuickAddButton";
import { EquipmentShopPrice } from "./EquipmentShopPrice";
import { useEquipmentReleaseMode } from "./EquipmentReleaseModeProvider";
import { useEquipmentCart } from "./use-equipment-cart";

export function EquipmentProductCard({
  product,
}: {
  product: EquipmentPublicProduct;
  showFeaturedChip?: boolean;
}) {
  const salesOpen = useEquipmentReleaseMode() === "open";
  const { items } = useEquipmentCart();
  const variantCount = product.variants.length;
  const href = `/club/materiel/${product.id}`;
  const cartQuantity = shopCartQuantityForProduct(items, product.id);
  const availability = product.tracksStock
    ? product.inStock
      ? "En stock"
      : "À commander"
    : "Prestation";
  const meta =
    variantCount > 1 ? `${availability} · ${variantCount} choix` : availability;

  return (
    <Box
      sx={{
        position: "relative",
        height: "100%",
        "@media (hover: hover)": {
          "&:hover .shop-tile": { bgcolor: SHOP_WALL_TILE_BG_HOVER },
          "&:hover .shop-tile img": { scale: "1.03" },
          "&:hover .shop-name": { color: "primary.main" },
        },
        "@media (prefers-reduced-motion: reduce)": {
          "&:hover .shop-tile img": { scale: "1" },
        },
      }}
    >
      <Box sx={{ position: "relative" }}>
        <Box
          component={Link}
          href={href}
          className="shop-tile"
          sx={{
            display: "block",
            borderRadius: "12px",
            overflow: "hidden",
            bgcolor: SHOP_WALL_TILE_BG,
            border: "1px solid",
            borderColor: SHOP_WALL_TILE_BORDER,
            transition: "background-color 180ms ease",
            "&:focus-visible": {
              outline: "2px solid",
              outlineColor: "primary.main",
              outlineOffset: 3,
            },
          }}
        >
          <EquipmentProductVisual
            category={product.category}
            imageUrl={product.imageUrl}
            name={product.name}
            size="tile"
          />
        </Box>
        {salesOpen ? <EquipmentQuickAddButton product={product} /> : null}
      </Box>
      <Box
        component={Link}
        href={href}
        sx={{
          display: "block",
          pt: 0.75,
          textDecoration: "none",
          color: "inherit",
        }}
      >
        <Typography
          className="shop-name"
          sx={{
            fontSize: { xs: 15, md: 16 },
            fontWeight: 800,
            lineHeight: 1.25,
            color: "text.primary",
            wordBreak: "break-word",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            transition: "color 160ms ease",
          }}
        >
          {product.name}
        </Typography>
        <Box sx={{ mt: 0.35 }}>
          <EquipmentShopPrice
            priceCents={product.priceCents}
            publicPriceCents={product.publicPriceCents}
          />
        </Box>
        <Stack
          direction="row"
          spacing={0.6}
          alignItems="center"
          sx={{ mt: 0.35 }}
        >
          {product.tracksStock ? (
            <Box
              aria-hidden
              sx={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                flexShrink: 0,
                bgcolor: product.inStock ? "success.main" : "transparent",
                border: product.inStock ? 0 : "1.5px solid",
                borderColor: "text.secondary",
              }}
            />
          ) : null}
          <Typography
            sx={{ fontSize: 12, fontWeight: 500, color: "text.secondary" }}
          >
            {meta}
          </Typography>
        </Stack>
        {salesOpen && cartQuantity > 0 ? (
          <Typography
            sx={{
              mt: 0.35,
              fontSize: 12,
              fontWeight: 700,
              color: "primary.main",
            }}
          >
            {shopCartQuantityLabel(cartQuantity)}
          </Typography>
        ) : null}
      </Box>
    </Box>
  );
}
