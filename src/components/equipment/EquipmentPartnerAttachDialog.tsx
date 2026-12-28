"use client";

import { useEffect, useState } from "react";
import {
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { ResponsiveDialog } from "@/components/ui";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import type { EquipmentPublicProduct } from "@/lib/equipment/types";
import type { RgSportIndexEntry } from "@/lib/equipment/rgsport-lookup";
import {
  attachEquipmentRgSportPartner,
  searchRgSport,
} from "./equipment-api";

export function EquipmentPartnerAttachDialog({
  product,
  onClose,
  onAttached,
}: {
  product: EquipmentPublicProduct | null;
  onClose: () => void;
  onAttached: () => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RgSportIndexEntry[]>([]);
  const [selected, setSelected] = useState<RgSportIndexEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runSearch(nextQuery: string) {
    setBusy(true);
    setError(null);
    try {
      setResults(await searchRgSport(nextQuery));
    } catch (err) {
      setError(
        requestErrorMessage(err, "Recherche impossible") ??
          "Recherche impossible"
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!product) return;
    const initialQuery = product.name;
    setQuery(initialQuery);
    setResults([]);
    setSelected(null);
    setError(null);
    if (initialQuery.trim().length < 2) return;
    let cancelled = false;
    setBusy(true);
    void searchRgSport(initialQuery)
      .then((hits) => {
        if (!cancelled) setResults(hits);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            requestErrorMessage(err, "Recherche impossible") ??
              "Recherche impossible"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [product]);

  return (
    <ResponsiveDialog
      open={product != null}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>
        {product?.partner?.id === "rgsport"
          ? "Fiche RG Sport"
          : "Rattacher à RG Sport"}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={1.5} sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Choisis la fiche. Les photos, la description et la référence se
            mettent à jour. Le prix club ne change pas.
          </Typography>
          {product?.partner?.sku ? (
            <Typography variant="body2">
              Fiche actuelle : Réf. {product.partner.sku}
            </Typography>
          ) : null}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
            <TextField
              label="Nom ou référence RG Sport"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              fullWidth
            />
            <Button
              variant="outlined"
              disabled={busy || query.trim().length < 2}
              onClick={() => {
                void runSearch(query);
              }}
              sx={{ minHeight: 48, width: { xs: "100%", sm: "auto" } }}
            >
              Chercher
            </Button>
          </Stack>
          {error ? (
            <Typography color="error" variant="body2">
              {error}
            </Typography>
          ) : null}
          <List dense>
            {results.map((hit) => (
              <ListItemButton
                key={hit.id}
                selected={selected?.id === hit.id}
                onClick={() => setSelected(hit)}
              >
                <ListItemText
                  primary={hit.label}
                  secondary={`Fiche ${hit.id}`}
                />
              </ListItemButton>
            ))}
          </List>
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
          Fermer
        </Button>
        {product?.partner?.id === "rgsport" && product.partner.productRef ? (
          <Button
            variant="outlined"
            disabled={busy}
            onClick={async () => {
              if (!product.partner?.productRef) return;
              setBusy(true);
              setError(null);
              try {
                await attachEquipmentRgSportPartner(
                  product.id,
                  product.partner.productRef
                );
                await onAttached();
                onClose();
              } catch (err) {
                setError(
                  requestErrorMessage(err, "Mise à jour impossible") ??
                    "Mise à jour impossible"
                );
              } finally {
                setBusy(false);
              }
            }}
            sx={{ minHeight: 48 }}
          >
            Mettre à jour la fiche
          </Button>
        ) : null}
        <Button
          variant="contained"
          disabled={busy || !product || !selected}
          onClick={async () => {
            if (!product || !selected) return;
            setBusy(true);
            setError(null);
            try {
              await attachEquipmentRgSportPartner(product.id, selected.id);
              await onAttached();
              onClose();
            } catch (err) {
              setError(
                requestErrorMessage(err, "Rattachement impossible") ??
                  "Rattachement impossible"
              );
            } finally {
              setBusy(false);
            }
          }}
          sx={{ minHeight: 48 }}
        >
          Rattacher et mettre à jour
        </Button>
      </DialogActions>
    </ResponsiveDialog>
  );
}
