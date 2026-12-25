"use client";

import Image from "next/image";
import { Box, Button, Stack, Typography } from "@mui/material";
import ArrowForward from "@mui/icons-material/ArrowForward";
import LocalOfferOutlined from "@mui/icons-material/LocalOfferOutlined";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import {
  HOME_HERO_IMAGE_ALT,
  HOME_HERO_IMAGE_SRC,
} from "@/lib/navigation/home-content";

export function EquipmentShopHero({
  onSeeSelection,
}: {
  onSeeSelection?: (() => void) | undefined;
}) {
  return (
    <Box
      component="header"
      sx={{
        position: "relative",
        borderRadius: "16px",
        overflow: "hidden",
        minHeight: { xs: 248, sm: 292, md: 328 },
        boxShadow: "0 8px 20px rgba(40, 48, 109, 0.12)",
      }}
    >
      <Image
        src={HOME_HERO_IMAGE_SRC}
        alt={HOME_HERO_IMAGE_ALT}
        fill
        priority
        sizes="(max-width: 1200px) 100vw, 1200px"
        style={{ objectFit: "cover", objectPosition: "center 28%" }}
      />
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(90deg, rgba(26, 33, 71, 0.92) 0%, rgba(26, 33, 71, 0.7) 48%, rgba(26, 33, 71, 0.22) 100%)",
        }}
      />
      <Stack
        spacing={1.5}
        sx={{
          position: "relative",
          zIndex: 1,
          p: { xs: 2.5, sm: 4 },
          maxWidth: 560,
          color: "common.white",
          minHeight: { xs: 248, sm: 292, md: 328 },
          justifyContent: "flex-end",
        }}
      >
        <Typography
          variant="overline"
          sx={{
            letterSpacing: "0.16em",
            color: "secondary.light",
            fontWeight: 700,
          }}
        >
          Boutique du club
        </Typography>
        <Typography
          component="h1"
          sx={{
            fontWeight: 800,
            lineHeight: 1.1,
            fontSize: { xs: "1.85rem", sm: "2.4rem", md: "2.75rem" },
          }}
        >
          Le matériel SQY Ping, au tarif adhérent.
        </Typography>
        <Typography sx={{ opacity: 0.92, lineHeight: 1.5, maxWidth: 420 }}>
          Parcourez le catalogue, puis retirez votre commande au gymnase.
        </Typography>
        {onSeeSelection ? (
          <Button
            variant="contained"
            color="secondary"
            endIcon={<ArrowForward />}
            onClick={onSeeSelection}
            sx={{ alignSelf: "flex-start", minHeight: 44, px: 2 }}
          >
            Voir la sélection
          </Button>
        ) : null}
        <Stack direction="row" spacing={2} useFlexGap flexWrap="wrap">
          <Stack direction="row" spacing={0.75} alignItems="center">
            <StorefrontOutlined sx={{ fontSize: 16, opacity: 0.9 }} />
            <Typography sx={{ fontSize: 13, fontWeight: 600, opacity: 0.88 }}>
              Retrait au gymnase
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.75} alignItems="center">
            <LocalOfferOutlined sx={{ fontSize: 16, opacity: 0.9 }} />
            <Typography sx={{ fontSize: 13, fontWeight: 600, opacity: 0.88 }}>
              Tarif adhérent
            </Typography>
          </Stack>
        </Stack>
      </Stack>
    </Box>
  );
}
