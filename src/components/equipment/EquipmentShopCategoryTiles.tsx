"use client";

import { useState, type ReactNode } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import Checkroom from "@mui/icons-material/Checkroom";
import CropLandscape from "@mui/icons-material/CropLandscape";
import HandymanOutlined from "@mui/icons-material/HandymanOutlined";
import Layers from "@mui/icons-material/Layers";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import SportsTennis from "@mui/icons-material/SportsTennis";
import type {
  EquipmentCategory,
  EquipmentCategoryRecord,
  EquipmentPublicProduct,
} from "@/lib/equipment/types";
import { EquipmentShopWallImage } from "./EquipmentShopWallImage";
import {
  SHOP_WALL_TILE_BG,
  SHOP_WALL_TILE_BORDER,
} from "./EquipmentProductVisual";

const ICONS: Record<string, ReactNode> = {
  bois: <CropLandscape />,
  revetements: <Layers />,
  raquettes: <SportsTennis />,
  textile: <Checkroom />,
  accessoires: <ShoppingBagOutlined />,
  services: <HandymanOutlined />,
};

function previewUrl(
  products: EquipmentPublicProduct[],
  categoryId: string
): string | null {
  return (
    products.find(
      (product) => product.category === categoryId && product.imageUrl
    )?.imageUrl ?? null
  );
}

function CategoryPreview({
  imageUrl,
  fallback,
}: {
  imageUrl: string | null;
  fallback: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  if (!imageUrl || failed) return fallback;
  return (
    <EquipmentShopWallImage
      src={imageUrl}
      alt=""
      zoom={false}
      onFail={() => setFailed(true)}
    />
  );
}

export function EquipmentShopCategoryTiles({
  categories,
  products,
  category,
  onCategory,
}: {
  categories: EquipmentCategoryRecord[];
  products: EquipmentPublicProduct[];
  category: EquipmentCategory | "all";
  onCategory: (value: EquipmentCategory | "all") => void;
}) {
  const tiles: Array<{ id: EquipmentCategory | "all"; label: string }> = [
    { id: "all", label: "Tout" },
    ...categories.map((item) => ({ id: item.id, label: item.label })),
  ];

  return (
    <Box
      sx={{
        display: "grid",
        gap: 1.25,
        gridTemplateColumns: {
          xs: "repeat(4, minmax(0, 1fr))",
          md: "repeat(7, minmax(0, 1fr))",
        },
      }}
    >
      {tiles.map((tile) => {
        const selected = category === tile.id;
        const imageUrl = tile.id === "all" ? null : previewUrl(products, tile.id);
        return (
          <ButtonBase
            key={tile.id}
            onClick={() => onCategory(tile.id)}
            aria-pressed={selected}
            sx={{
              display: "block",
              textAlign: "center",
              borderRadius: "12px",
              minHeight: 44,
              minWidth: 0,
            }}
          >
            <Box
              sx={{
                position: "relative",
                height: { xs: 88, sm: 104 },
                borderRadius: "12px",
                overflow: "hidden",
                bgcolor: SHOP_WALL_TILE_BG,
                border: "1px solid",
                borderColor: SHOP_WALL_TILE_BORDER,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "primary.main",
                outline: selected ? "2px solid" : "none",
                outlineColor: "primary.main",
                outlineOffset: 0,
                "& svg": { fontSize: 32 },
              }}
            >
              <CategoryPreview
                key={imageUrl ?? tile.id}
                imageUrl={imageUrl}
                fallback={ICONS[tile.id] ?? <ShoppingBagOutlined />}
              />
            </Box>
            <Typography
              sx={{
                display: "block",
                px: 0.5,
                pt: 0.75,
                fontSize: 13,
                fontWeight: 600,
                lineHeight: 1.2,
                color: selected ? "primary.main" : "text.primary",
              }}
            >
              {tile.label}
            </Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
}
