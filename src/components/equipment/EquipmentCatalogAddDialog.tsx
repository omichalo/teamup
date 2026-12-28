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
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { centsFromEuros, eurosFromCents } from "@/lib/equipment/price-input";
import {
  rgSportPartnerLink,
  type EquipmentPartnerLink,
} from "@/lib/equipment/partners";
import {
  tracksStockDefaultForCategory,
  variantProfileForCategory,
} from "@/lib/equipment/categories";
import type {
  EquipmentCategory,
  EquipmentCategoryRecord,
} from "@/lib/equipment/types";
import { defaultVariantsForProfile } from "@/lib/equipment/variants";
import { saveEquipmentProduct, seedEquipmentCatalogRequest } from "./equipment-api";
import { useEquipmentReleaseMode } from "./EquipmentReleaseModeProvider";
import { EquipmentRgSportSearch } from "./EquipmentRgSportSearch";

export function EquipmentCatalogAddDialog({
  open,
  categories,
  onClose,
  onSaved,
  onMessage,
}: {
  open: boolean;
  categories: EquipmentCategoryRecord[];
  onClose: () => void;
  onSaved: () => Promise<void>;
  onMessage: (message: string) => void;
}) {
  const salesOpen = useEquipmentReleaseMode() === "open";
  const [name, setName] = useState("");
  const [category, setCategory] = useState<EquipmentCategory>("revetements");
  const [price, setPrice] = useState("");
  const [publicPrice, setPublicPrice] = useState("");
  const [partner, setPartner] = useState<EquipmentPartnerLink | null>(null);
  const [description, setDescription] = useState("");
  const [tracksStock, setTracksStock] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const next =
      categories.find((item) => item.id === "revetements") ?? categories[0];
    if (!next) return;
    setCategory(next.id);
    setTracksStock(next.tracksStockDefault);
  }, [categories, open]);

  return (
    <ResponsiveDialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Ajouter un article</DialogTitle>
      <DialogContent>
        <Stack spacing={1.5} sx={{ pt: 1 }}>
          {salesOpen ? <Button
            variant="outlined"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const result = await seedEquipmentCatalogRequest();
                onMessage(
                  `Catalogue importé : ${result.products} articles, ${result.stockLines} lignes de stock.`
                );
                await onSaved();
                onClose();
              } finally {
                setBusy(false);
              }
            }}
            sx={{ minHeight: 44 }}
          >
            Importer le catalogue club
          </Button> : null}
          <EquipmentRgSportSearch
            onPick={(hint) => {
              setName(hint.name);
              setDescription(hint.description);
              setPartner(
                rgSportPartnerLink({
                  productRef: hint.id,
                  sku: hint.sku,
                  url: hint.url,
                  publicPriceCents: hint.publicPriceCents,
                })
              );
              setPublicPrice(eurosFromCents(hint.publicPriceCents));
              onMessage(
                hint.publicPriceCents != null
                  ? `Prix public proposé : ${formatCentsAsEuros(hint.publicPriceCents)}. Saisissez le prix club.`
                  : "Fiche trouvée. Saisissez le prix club."
              );
            }}
          />
          <TextField
            label="Nom"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <TextField
            select
            label="Rayon"
            value={category}
            onChange={(event) => {
              const next = event.target.value as EquipmentCategory;
              setCategory(next);
              setTracksStock(tracksStockDefaultForCategory(next, categories));
            }}
          >
            {categories
              .filter((item) => !item.archived)
              .map((item) => (
                <MenuItem key={item.id} value={item.id}>
                  {item.label}
                </MenuItem>
              ))}
          </TextField>
          <TextField
            label="Prix club (€)"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
          />
          <TextField
            label="Prix public (€)"
            value={publicPrice}
            onChange={(event) => setPublicPrice(event.target.value)}
            helperText="Optionnel. Barré en boutique s’il est supérieur au prix club."
          />
          <FormControlLabel
            control={
              <Switch
                checked={tracksStock}
                onChange={(_event, checked) => setTracksStock(checked)}
              />
            }
            label="Suivi en stock"
          />
          <Typography variant="body2" color="text.secondary">
            Décochez pour une prestation club, sans stock ni fiche fournisseur.
          </Typography>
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
          disabled={busy || !name.trim()}
          onClick={async () => {
            setBusy(true);
            try {
              await saveEquipmentProduct({
                name,
                category,
                priceCents: centsFromEuros(price),
                publicPriceCents: centsFromEuros(publicPrice),
                description,
                partner: tracksStock ? partner : null,
                tracksStock,
                variants: defaultVariantsForProfile(
                  variantProfileForCategory(category, categories)
                ),
                active: true,
                featured: false,
              });
              setName("");
              setPrice("");
              setPublicPrice("");
              setPartner(null);
              setDescription("");
              setCategory("revetements");
              setTracksStock(true);
              await onSaved();
              onClose();
            } finally {
              setBusy(false);
            }
          }}
          sx={{ minHeight: 48 }}
        >
          Ajouter l’article
        </Button>
      </DialogActions>
    </ResponsiveDialog>
  );
}
