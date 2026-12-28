"use client";

import { useState } from "react";
import { Button, Chip, Stack, TextField, Typography } from "@mui/material";
import type {
  EquipmentVariant,
  EquipmentVariantProfile,
} from "@/lib/equipment/types";
import {
  ensureVariant,
  formatVariantLabel,
} from "@/lib/equipment/variants";

export function EquipmentCatalogVariantEditor({
  variantProfile,
  variants,
  stockByVariant,
  onChange,
}: {
  variantProfile: EquipmentVariantProfile;
  variants: EquipmentVariant[];
  stockByVariant: Record<string, number>;
  onChange: (variants: EquipmentVariant[]) => void;
}) {
  const [thickness, setThickness] = useState("");
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [handle, setHandle] = useState("");

  const showThickness = variantProfile === "rubber";
  const showColor = variantProfile === "rubber";
  const showSize = variantProfile === "textile";
  const showHandle = variantProfile === "blade";
  const canAdd = showThickness || showColor || showSize || showHandle;

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">Déclinaisons</Typography>
      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
        {variants.map((variant) => {
          const qty = stockByVariant[variant.id] ?? 0;
          const label = `${formatVariantLabel(variant)}${qty > 0 ? ` · ${qty}` : ""}`;
          if (variants.length <= 1) {
            return <Chip key={variant.id} label={label} />;
          }
          return (
            <Chip
              key={variant.id}
              label={label}
              onDelete={() =>
                onChange(variants.filter((item) => item.id !== variant.id))
              }
            />
          );
        })}
      </Stack>
      {canAdd ? (
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          useFlexGap
        >
          {showThickness ? (
            <TextField
              label="Épaisseur"
              value={thickness}
              onChange={(event) => setThickness(event.target.value)}
              size="small"
            />
          ) : null}
          {showColor ? (
            <TextField
              label="Couleur"
              value={color}
              onChange={(event) => setColor(event.target.value)}
              size="small"
            />
          ) : null}
          {showSize ? (
            <TextField
              label="Taille"
              value={size}
              onChange={(event) => setSize(event.target.value)}
              size="small"
            />
          ) : null}
          {showHandle ? (
            <TextField
              label="Manche"
              value={handle}
              onChange={(event) => setHandle(event.target.value)}
              size="small"
            />
          ) : null}
          <Button
            variant="outlined"
            sx={{ minHeight: 44 }}
            disabled={
              !(
                (showThickness && thickness.trim()) ||
                (showColor && color.trim()) ||
                (showSize && size.trim()) ||
                (showHandle && handle.trim())
              )
            }
            onClick={() => {
              const next = ensureVariant(variants, {
                thickness: showThickness ? thickness : null,
                color: showColor ? color : null,
                size: showSize ? size : null,
                handle: showHandle ? handle : null,
              });
              onChange(next.variants);
              setThickness("");
              setColor("");
              setSize("");
              setHandle("");
            }}
          >
            Ajouter
          </Button>
        </Stack>
      ) : (
        <Typography variant="body2" color="text.secondary">
          Cet article a une seule déclinaison.
        </Typography>
      )}
    </Stack>
  );
}
