"use client";

import { useEffect, useState } from "react";
import {
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { ResponsiveDialog } from "@/components/ui";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import type { EquipmentPublicProduct } from "@/lib/equipment/types";
import { formatVariantLabel } from "@/lib/equipment/variants";
import { saveEquipmentStock } from "./equipment-api";

export type EquipmentStockMoveMode = "inbound" | "set";

export function EquipmentStockMoveDialog({
  open,
  mode,
  products,
  initialProductId,
  initialVariantId,
  initialAvailable,
  onClose,
  onSaved,
}: {
  open: boolean;
  mode: EquipmentStockMoveMode;
  products: EquipmentPublicProduct[];
  initialProductId: string;
  initialVariantId: string;
  initialAvailable: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [productId, setProductId] = useState(initialProductId);
  const [variantId, setVariantId] = useState(initialVariantId);
  const [quantity, setQuantity] = useState("1");
  const [available, setAvailable] = useState(String(initialAvailable));
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const selected = products.find((product) => product.id === productId);

  function countedQty(nextProductId: string, nextVariantId: string): string {
    const product = products.find((item) => item.id === nextProductId);
    return String(product?.stockByVariant[nextVariantId] ?? 0);
  }

  useEffect(() => {
    if (!open) return;
    setProductId(initialProductId);
    setVariantId(initialVariantId);
    setQuantity("1");
    setAvailable(countedQty(initialProductId, initialVariantId));
    setReason(mode === "inbound" ? "Entrée hors commande fournisseur" : "Inventaire");
    setError(null);
    // countedQty depends on products; reload while open should not reset a count in progress.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAvailable, initialProductId, initialVariantId, mode, open]);

  return (
    <ResponsiveDialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        {mode === "inbound" ? "Entrée en stock" : "Inventaire"}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={1.5} sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            {mode === "inbound"
              ? "Ajoutez une quantité reçue hors lot fournisseur. Elle sert d’abord les commandes en attente."
              : "Indiquez la quantité comptée. L’écart est enregistré comme inventaire."}
          </Typography>
          <TextField
            select
            label="Article"
            value={productId}
            onChange={(event) => {
              const nextProductId = event.target.value;
              const product = products.find((item) => item.id === nextProductId);
              const nextVariantId = product?.variants[0]?.id ?? "default";
              setProductId(nextProductId);
              setVariantId(nextVariantId);
              setAvailable(countedQty(nextProductId, nextVariantId));
            }}
          >
            {products.map((product) => (
              <MenuItem key={product.id} value={product.id}>
                {product.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Déclinaison"
            value={variantId}
            onChange={(event) => {
              const nextVariantId = event.target.value;
              setVariantId(nextVariantId);
              setAvailable(countedQty(productId, nextVariantId));
            }}
          >
            {(selected?.variants ?? []).map((variant) => (
              <MenuItem key={variant.id} value={variant.id}>
                {formatVariantLabel(variant)}
              </MenuItem>
            ))}
          </TextField>
          {mode === "inbound" ? (
            <TextField
              label="Quantité reçue"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          ) : (
            <TextField
              label="Quantité comptée"
              value={available}
              onChange={(event) => setAvailable(event.target.value)}
            />
          )}
          <TextField
            label="Motif"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          {error ? (
            <Typography color="error" variant="body2">
              {error}
            </Typography>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions
        sx={{
          flexDirection: { xs: "column-reverse", sm: "row" },
          alignItems: { xs: "stretch", sm: "center" },
          gap: 1,
          px: 3,
          pb: 2,
        }}
      >
        <Button onClick={onClose} sx={{ minHeight: 44 }}>
          Annuler
        </Button>
        <Button
          variant="contained"
          disabled={
            busy ||
            !productId ||
            reason.trim().length < 2 ||
            (mode === "inbound"
              ? !Number.isInteger(Number(quantity)) || Number(quantity) < 1
              : !Number.isInteger(Number(available)) || Number(available) < 0)
          }
          onClick={() => {
            setBusy(true);
            setError(null);
            const payload =
              mode === "inbound"
                ? {
                    mode: "inbound" as const,
                    productId,
                    variantId,
                    quantity: Number(quantity),
                    reason: reason.trim(),
                  }
                : {
                    mode: "set" as const,
                    productId,
                    variantId,
                    available: Number(available),
                    reason: reason.trim(),
                  };
            void saveEquipmentStock(payload)
              .then(async () => {
                await onSaved();
                onClose();
              })
              .catch((err: unknown) =>
                setError(
                  requestErrorMessage(err, "Stock impossible") ??
                    "Stock impossible"
                )
              )
              .finally(() => setBusy(false));
          }}
          sx={{ minHeight: 48 }}
        >
          Enregistrer
        </Button>
      </DialogActions>
    </ResponsiveDialog>
  );
}
