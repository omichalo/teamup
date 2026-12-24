"use client";

import { useEffect, useState } from "react";
import { Button, Chip, Paper, Stack, TextField, Typography } from "@mui/material";
import type { EquipmentCategoryRecord } from "@/lib/equipment/types";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import { saveEquipmentCategory } from "./equipment-api";

const PROFILE_LABELS: Record<EquipmentCategoryRecord["variantProfile"], string> =
  {
    simple: "Une déclinaison",
    rubber: "Épaisseur et couleur",
    blade: "Manche",
    textile: "Taille",
  };

export function EquipmentCatalogCategoryRow({
  category,
  busy,
  onBusy,
  onError,
  onChanged,
}: {
  category: EquipmentCategoryRecord;
  busy: boolean;
  onBusy: (busy: boolean) => void;
  onError: (message: string | null) => void;
  onChanged: () => Promise<void>;
}) {
  const [label, setLabel] = useState(category.label);

  useEffect(() => {
    setLabel(category.label);
  }, [category.label]);

  async function save(body: unknown) {
    onBusy(true);
    onError(null);
    try {
      await saveEquipmentCategory(body, category.id);
      await onChanged();
    } catch (err) {
      onError(
        requestErrorMessage(err, "Rayon impossible") ?? "Rayon impossible"
      );
    } finally {
      onBusy(false);
    }
  }

  return (
    <Paper variant="outlined" sx={{ p: 1.5 }}>
      <Stack spacing={1}>
        <TextField
          label="Nom du rayon"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          disabled={busy}
        />
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
          <Chip size="small" label={PROFILE_LABELS[category.variantProfile]} />
          <Chip
            size="small"
            variant="outlined"
            label={
              category.tracksStockDefault ? "Suivi en stock" : "Sans stock"
            }
          />
          {category.archived ? (
            <Chip size="small" label="Archivé" />
          ) : null}
        </Stack>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
          <Button
            variant="outlined"
            disabled={busy || label.trim().length < 2 || label.trim() === category.label}
            onClick={() => void save({ label: label.trim() })}
            sx={{ minHeight: 44 }}
          >
            Enregistrer le nom
          </Button>
          <Button
            variant="outlined"
            disabled={busy}
            onClick={() => void save({ archived: !category.archived })}
            sx={{ minHeight: 44 }}
          >
            {category.archived ? "Réactiver" : "Archiver"}
          </Button>
        </Stack>
        {category.archived ? (
          <Typography variant="body2" color="text.secondary">
            Ce rayon n’apparaît plus en boutique. Réactivez-le pour y ranger à
            nouveau des articles.
          </Typography>
        ) : null}
      </Stack>
    </Paper>
  );
}
