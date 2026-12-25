"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Box, Skeleton } from "@mui/material";
import Checkroom from "@mui/icons-material/Checkroom";
import CropLandscape from "@mui/icons-material/CropLandscape";
import HandymanOutlined from "@mui/icons-material/HandymanOutlined";
import Layers from "@mui/icons-material/Layers";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import SportsTennis from "@mui/icons-material/SportsTennis";
import type { EquipmentCategory } from "@/lib/equipment/types";
import { EquipmentShopWallImage } from "./EquipmentShopWallImage";

const ICONS: Record<string, ReactNode> = {
  bois: <CropLandscape />,
  revetements: <Layers />,
  raquettes: <SportsTennis />,
  textile: <Checkroom />,
  accessoires: <ShoppingBagOutlined />,
  services: <HandymanOutlined />,
};

export const SHOP_WALL_TILE_BG = "#e4e7f2";
export const SHOP_WALL_TILE_BG_HOVER = "#d9ddea";
export const SHOP_WALL_TILE_BORDER = "rgba(40,48,109,0.10)";

export type EquipmentProductVisualSize = "tile" | "card" | "detail" | "thumb";

const SIZE_SX: Record<
  EquipmentProductVisualSize,
  {
    height?: number | Record<string, number>;
    aspectRatio?: string;
    icon: number;
    pad: number | string | Record<string, string>;
    radius: number | string;
  }
> = {
  tile: {
    aspectRatio: "1 / 1",
    icon: 56,
    pad: 0,
    radius: "12px",
  },
  card: { height: { xs: 148, sm: 196, md: 220 }, icon: 40, pad: 1.5, radius: 0 },
  detail: { height: { xs: 240, sm: 300, md: 360 }, icon: 56, pad: 1.5, radius: 0 },
  thumb: { height: 72, icon: 28, pad: 0.5, radius: 0 },
};

export function EquipmentProductVisual({
  category,
  imageUrl,
  name,
  size = "card",
  height,
}: {
  category: EquipmentCategory;
  categoryLabel?: string;
  imageUrl: string | null;
  name: string;
  size?: EquipmentProductVisualSize;
  height?: number;
}) {
  const spec = SIZE_SX[size];
  const wall = size === "tile";
  const resolvedHeight = height ?? spec.height;
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const frameSx = {
    position: "relative" as const,
    width: "100%",
    height: spec.aspectRatio ? "auto" : resolvedHeight,
    aspectRatio: spec.aspectRatio,
    borderRadius: spec.radius,
    overflow: "hidden",
    bgcolor: wall ? SHOP_WALL_TILE_BG : "#ffffff",
  };

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [imageUrl]);

  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, [imageUrl]);

  if (imageUrl && !failed) {
    if (wall) {
      return (
        <Box sx={frameSx}>
          <EquipmentShopWallImage
            src={imageUrl}
            alt={name}
            onFail={() => setFailed(true)}
          />
        </Box>
      );
    }
    return (
      <Box
        sx={{
          ...frameSx,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {!loaded ? (
          <Skeleton
            variant="rectangular"
            sx={{ position: "absolute", inset: 0, height: "100%" }}
          />
        ) : null}
        <Box
          component="img"
          ref={imgRef}
          src={imageUrl}
          alt={name}
          loading={size === "detail" ? "eager" : "lazy"}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          sx={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            display: "block",
            p: spec.pad,
            boxSizing: "border-box",
            opacity: loaded ? 1 : 0,
            transition: "opacity 160ms ease, transform 240ms ease",
          }}
        />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        ...frameSx,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: wall ? "rgba(40,48,109,0.28)" : "rgba(40,48,109,0.32)",
      }}
    >
      <Box sx={{ "& svg": { fontSize: spec.icon } }} aria-hidden>
        {ICONS[category] ?? ICONS.accessoires}
      </Box>
    </Box>
  );
}
