"use client";

import { useEffect, useState } from "react";
import {
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { ResponsiveDialog } from "@/components/ui";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import type {
  EquipmentCategoryRecord,
  EquipmentPartnerMatch,
  EquipmentVariantProfile,
} from "@/lib/equipment/types";
import {
  fetchEquipmentCategories,
  saveEquipmentCategory,
} from "./equipment-api";
import { EquipmentCatalogCategoryRow } from "./EquipmentCatalogCategoryRow";

const PROFILE_LABELS: Record<EquipmentVariantProfile, string> = {
  simple: "Une seule déclinaison",
  rubber: "Épaisseur et couleur",
  blade: "Manche",
  textile: "Taille",
};

const PARTNER_MATCH_LABELS: Record<EquipmentPartnerMatch | "none", string> = {
  none: "Aucune fiche RG Sport",
  bois: "Fiches bois",
  revetements: "Fiches revêtements",
  raquettes: "Fiches raquettes",
};

export function EquipmentCatalogCategoriesDialog({
  open,
  onClose,
  onChanged,
}: {
  open: boolean;
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const [categories, setCategories] = useState<EquipmentCategoryRecord[]>([]);
  const [label, setLabel] = useState("");
  const [variantProfile, setVariantProfile] =
    useState<EquipmentVariantProfile>("simple");
  const [tracksStockDefault, setTracksStockDefault] = useState(true);
  const [partnerMatch, setPartnerMatch] = useState<EquipmentPartnerMatch | "none">(
    "none"
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function reload() {
    setCategories(await fetchEquipmentCategories("manage"));
  }

  useEffect(() => {
    if (!open) return;
    reload().catch((err: unknown) =>
      setError(
        requestErrorMessage(err, "Rayons indisponibles") ??
          "Rayons indisponibles"
      )
    );
  }, [open]);

  return (
    <ResponsiveDialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Rayons du catalogue</DialogTitle>
      <DialogContent>
        <Stack spacing={1.5} sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Rangez les articles par rayon. Un rayon encore utilisé ne peut pas
            être archivé.
          </Typography>
          {error ? (
            <Typography color="error" variant="body2">
              {error}
            </Typography>
          ) : null}
          {categories.map((category) => (
            <EquipmentCatalogCategoryRow
              key={category.id}
              category={category}
              busy={busy}
              onBusy={setBusy}
              onError={setError}
              onChanged={async () => {
                await reload();
                await onChanged();
              }}
            />
          ))}
          <Typography variant="subtitle2">Nouveau rayon</Typography>
          <TextField
            label="Nom du rayon"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
          />
          <TextField
            select
            label="Déclinaisons"
            value={variantProfile}
            onChange={(event) =>
              setVariantProfile(event.target.value as EquipmentVariantProfile)
            }
          >
            {(Object.keys(PROFILE_LABELS) as EquipmentVariantProfile[]).map(
              (profile) => (
                <MenuItem key={profile} value={profile}>
                  {PROFILE_LABELS[profile]}
                </MenuItem>
              )
            )}
          </TextField>
          <TextField
            select
            label="Aide RG Sport"
            value={partnerMatch}
            onChange={(event) =>
              setPartnerMatch(
                event.target.value as EquipmentPartnerMatch | "none"
              )
            }
          >
            {(
              Object.keys(PARTNER_MATCH_LABELS) as Array<
                EquipmentPartnerMatch | "none"
              >
            ).map((value) => (
              <MenuItem key={value} value={value}>
                {PARTNER_MATCH_LABELS[value]}
              </MenuItem>
            ))}
          </TextField>
          <FormControlLabel
            control={
              <Switch
                checked={tracksStockDefault}
                onChange={(_event, checked) => setTracksStockDefault(checked)}
              />
            }
            label="Suivi en stock par défaut"
          />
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
        <Button
          variant="contained"
          disabled={busy || label.trim().length < 2}
          onClick={() => {
            setBusy(true);
            setError(null);
            void saveEquipmentCategory({
              label: label.trim(),
              variantProfile,
              tracksStockDefault,
              partnerMatch: partnerMatch === "none" ? null : partnerMatch,
            })
              .then(async () => {
                setLabel("");
                setVariantProfile("simple");
                setTracksStockDefault(true);
                setPartnerMatch("none");
                await reload();
                await onChanged();
              })
              .catch((err: unknown) =>
                setError(
                  requestErrorMessage(err, "Rayon impossible") ??
                    "Rayon impossible"
                )
              )
              .finally(() => setBusy(false));
          }}
          sx={{ minHeight: 48 }}
        >
          Ajouter le rayon
        </Button>
      </DialogActions>
    </ResponsiveDialog>
  );
}
