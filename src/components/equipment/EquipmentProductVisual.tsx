"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Box, Skeleton, Typography } from "@mui/material";
import Checkroom from "@mui/icons-material/Checkroom";
import CropLandscape from "@mui/icons-material/CropLandscape";
import HandymanOutlined from "@mui/icons-material/HandymanOutlined";
import Layers from "@mui/icons-material/Layers";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import SportsTennis from "@mui/icons-material/SportsTennis";
import { builtinEquipmentCategoryLabel } from "@/lib/equipment/categories";
import type { EquipmentCategory } from "@/lib/equipment/types";

const TONES: Record<string, { bg: string; fg: string }> = {
  bois: { bg: "rgba(40,48,109,0.08)", fg: "#28306d" },
  revetements: { bg: "rgba(241,134,31,0.16)", fg: "#d16a0a" },
  raquettes: { bg: "rgba(26,33,71,0.10)", fg: "#1a2147" },
  textile: { bg: "rgba(74,90,138,0.12)", fg: "#4a5a8a" },
  accessoires: { bg: "rgba(82,88,113,0.10)", fg: "#525871" },
  services: { bg: "rgba(209,106,10,0.12)", fg: "#d16a0a" },
};

const ICONS: Record<string, ReactNode> = {
  bois: <CropLandscape />,
  revetements: <Layers />,
  raquettes: <SportsTennis />,
  textile: <Checkroom />,
  accessoires: <ShoppingBagOutlined />,
  services: <HandymanOutlined />,
};

export type EquipmentProductVisualSize = "card" | "detail" | "thumb";

const SIZE_SX: Record<
  EquipmentProductVisualSize,
  { height: number | Record<string, number>; icon: number; showLabel: boolean }
> = {
  card: { height: { xs: 140, sm: 176, md: 196 }, icon: 36, showLabel: true },
  detail: { height: { xs: 240, sm: 300, md: 360 }, icon: 56, showLabel: true },
  thumb: { height: 72, icon: 28, showLabel: false },
};

export function EquipmentProductVisual({
  category,
  categoryLabel,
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
  const resolvedHeight = height ?? spec.height;
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [imageUrl]);

  if (imageUrl && !failed) {
    return (
      <Box
        sx={{
          position: "relative",
          width: "100%",
          height: resolvedHeight,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "background.paper",
          p: size === "thumb" ? 0.5 : 1.5,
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
            opacity: loaded ? 1 : 0,
            transition: "opacity 160ms ease",
          }}
        />
      </Box>
    );
  }

  const tone = TONES[category] ?? {
    bg: "rgba(82,88,113,0.10)",
    fg: "#525871",
  };
  return (
    <Box
      sx={{
        height: resolvedHeight,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 1,
        px: 1.5,
        bgcolor: tone.bg,
        color: tone.fg,
      }}
    >
      <Box sx={{ "& svg": { fontSize: spec.icon } }} aria-hidden>
        {ICONS[category] ?? ICONS.accessoires}
      </Box>
      {spec.showLabel ? (
        <Typography
          variant="caption"
          sx={{ fontWeight: 700, letterSpacing: 0.3, textAlign: "center" }}
        >
          {categoryLabel ?? builtinEquipmentCategoryLabel(category)}
        </Typography>
      ) : null}
    </Box>
  );
}
