"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Box, Button, IconButton } from "@mui/material";
import { visuallyHidden } from "@mui/utils";
import Add from "@mui/icons-material/Add";
import Check from "@mui/icons-material/Check";
import type { EquipmentPublicProduct } from "@/lib/equipment/types";
import { shopQuickAddVariantId } from "@/lib/equipment/quick-add";
import { useEquipmentCart } from "./use-equipment-cart";

const ADDED_MS = 1200;

const OVERLAY_SX = {
  position: "absolute",
  right: 10,
  bottom: 10,
  boxShadow: "0 1px 3px rgba(31,34,51,0.12)",
} as const;

export function EquipmentQuickAddButton({
  product,
}: {
  product: EquipmentPublicProduct;
}) {
  const router = useRouter();
  const { addItem } = useEquipmentCart();
  const href = `/club/materiel/${product.id}`;
  const variantId = shopQuickAddVariantId(product);
  const needsChoice = product.variants.length !== 1;
  const disabled = product.priceCents == null;
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(() => setJustAdded(false), ADDED_MS);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  function handleClick() {
    if (!variantId) {
      router.push(href);
      return;
    }
    addItem({
      productId: product.id,
      variantId,
      quantity: 1,
    });
    setJustAdded(true);
  }

  if (needsChoice) {
    return (
      <Button
        aria-label={`Choisir une variante de ${product.name}`}
        disabled={disabled}
        onClick={handleClick}
        sx={{
          ...OVERLAY_SX,
          minHeight: 44,
          minWidth: 0,
          px: 1.5,
          bgcolor: "#ffffff",
          color: "primary.main",
          fontSize: 13,
          fontWeight: 700,
          textTransform: "none",
          borderRadius: "22px",
          "&:hover": { bgcolor: "primary.main", color: "common.white" },
          "&.Mui-disabled": {
            bgcolor: "action.disabledBackground",
            boxShadow: "none",
          },
        }}
      >
        Choisir
      </Button>
    );
  }

  return (
    <>
      <IconButton
        aria-label={
          justAdded
            ? `${product.name} ajouté au panier`
            : `Ajouter ${product.name} au panier`
        }
        disabled={disabled}
        onClick={handleClick}
        sx={{
          ...OVERLAY_SX,
          width: 44,
          height: 44,
          bgcolor: justAdded ? "primary.main" : "#ffffff",
          color: justAdded ? "common.white" : "primary.main",
          "&:hover": { bgcolor: "primary.main", color: "common.white" },
          "&.Mui-disabled": {
            bgcolor: "action.disabledBackground",
            boxShadow: "none",
          },
          "&:focus-visible": {
            outline: "2px solid",
            outlineColor: "primary.main",
            outlineOffset: 2,
          },
        }}
      >
        {justAdded ? <Check /> : <Add />}
      </IconButton>
      <Box component="span" aria-live="polite" style={visuallyHidden}>
        {justAdded ? `${product.name} ajouté au panier` : ""}
      </Box>
    </>
  );
}
