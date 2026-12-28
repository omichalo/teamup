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
import { equipmentPartnerLabel } from "@/lib/equipment/partners";
import { centsFromEuros, eurosFromCents } from "@/lib/equipment/price-input";
import { variantProfileForCategory } from "@/lib/equipment/categories";
import type {
  EquipmentCategory,
  EquipmentCategoryRecord,
  EquipmentPartnerLink,
  EquipmentPublicProduct,
  EquipmentVariant,
} from "@/lib/equipment/types";
import { defaultVariantsForProfile } from "@/lib/equipment/variants";
import {
  deleteEquipmentProductRequest,
  saveEquipmentProduct,
  uploadEquipmentProductImage,
} from "./equipment-api";
import { useEquipmentReleaseMode } from "./EquipmentReleaseModeProvider";
import { EquipmentCatalogVariantEditor } from "./EquipmentCatalogVariantEditor";

export function EquipmentCatalogEditDialog({
  product,
  categories,
  onClose,
  onSaved,
  onDeleted,
  onAttach,
}: {
  product: EquipmentPublicProduct | null;
  categories: EquipmentCategoryRecord[];
  onClose: () => void;
  onSaved: () => Promise<void>;
  onDeleted: () => Promise<void>;
  onAttach: () => void;
}) {
  const salesOpen = useEquipmentReleaseMode() === "open";
  const [name, setName] = useState("");
  const [category, setCategory] = useState<EquipmentCategory>("revetements");
  const [price, setPrice] = useState("");
  const [publicPrice, setPublicPrice] = useState("");
  const [description, setDescription] = useState("");
  const [active, setActive] = useState(false);
  const [tracksStock, setTracksStock] = useState(true);
  const [partner, setPartner] = useState<EquipmentPartnerLink | null>(null);
  const [variants, setVariants] = useState<EquipmentVariant[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    setName(product.name);
    setCategory(product.category);
    setPrice(eurosFromCents(product.priceCents));
    setPublicPrice(eurosFromCents(product.publicPriceCents));
    setDescription(product.description);
    setActive(product.active);
    setTracksStock(product.tracksStock);
    setPartner(product.partner);
    setVariants(product.variants);
    setConfirmDelete(false);
    setError(null);
    // Recharger la fiche après une photo ne doit pas écraser une saisie en cours.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    setPartner(product.partner);
    setPublicPrice((current) =>
      current.trim() ? current : eurosFromCents(product.publicPriceCents)
    );
  }, [product]);

  return (
    <ResponsiveDialog
      open={product != null}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>Modifier l’article</DialogTitle>
      <DialogContent>
        <Stack spacing={1.5} sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Un article actif n’apparaît en boutique que s’il a un prix club.
          </Typography>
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
              if (next !== product?.category) {
                setVariants(
                  defaultVariantsForProfile(
                    variantProfileForCategory(next, categories)
                  )
                );
              } else if (product) {
                setVariants(product.variants);
              }
            }}
            helperText="Changer de rayon remplace les déclinaisons. Vide d’abord le stock des anciennes."
          >
            {categories
              .filter((item) => !item.archived || item.id === category)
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
            helperText="Exemple : 27,86"
          />
          <TextField
            label="Prix public (€)"
            value={publicPrice}
            onChange={(event) => setPublicPrice(event.target.value)}
            helperText="Barré en boutique s’il est supérieur au prix club."
          />
          <TextField
            label="Description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            multiline
            minRows={3}
          />
          <FormControlLabel
            control={
              <Switch
                checked={active}
                onChange={(_event, checked) => setActive(checked)}
              />
            }
            label="Actif"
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
          <Stack spacing={0.5}>
            <Typography variant="subtitle2">Partenaire</Typography>
            <Typography variant="body2" color="text.secondary">
              {partner
                ? `${equipmentPartnerLabel(partner.id) ?? "Partenaire"}${
                    partner.sku ? ` · Réf. ${partner.sku}` : ""
                  }`
                : "Aucun partenaire"}
            </Typography>
            {partner ? (
              <Button
                variant="outlined"
                onClick={() => setPartner(null)}
                sx={{ minHeight: 44, alignSelf: "flex-start" }}
              >
                Détacher du partenaire
              </Button>
            ) : tracksStock ? (
              <Button
                variant="outlined"
                onClick={onAttach}
                sx={{ minHeight: 44, alignSelf: "flex-start" }}
              >
                Rattacher à RG Sport
              </Button>
            ) : null}
          </Stack>
          <EquipmentCatalogVariantEditor
            variantProfile={variantProfileForCategory(category, categories)}
            variants={variants}
            stockByVariant={product?.stockByVariant ?? {}}
            onChange={setVariants}
          />
          <Button
            component="label"
            variant="outlined"
            sx={{ minHeight: 44, alignSelf: "flex-start" }}
          >
            {product?.imageUrl ? "Changer la photo" : "Ajouter une photo"}
            <input
              hidden
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file || !product) return;
                setBusy(true);
                setError(null);
                void uploadEquipmentProductImage(product.id, file)
                  .then(() => onSaved())
                  .catch((err: unknown) =>
                    setError(
                      requestErrorMessage(err, "Photo impossible") ??
                        "Photo impossible"
                    )
                  )
                  .finally(() => setBusy(false));
              }}
            />
          </Button>
          {salesOpen && confirmDelete ? (
            <Typography color="error" variant="body2">
              Supprimer « {product?.name} » du catalogue ? Les commandes déjà
              livrées gardent leur nom et leur prix.
            </Typography>
          ) : null}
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
        {salesOpen ? <Button
          color="error"
          disabled={busy || !product}
          onClick={() => {
            if (!product) return;
            if (!confirmDelete) {
              setConfirmDelete(true);
              return;
            }
            setBusy(true);
            setError(null);
            void deleteEquipmentProductRequest(product.id)
              .then(async () => {
                await onDeleted();
                onClose();
              })
              .catch((err: unknown) => {
                setConfirmDelete(false);
                setError(
                  requestErrorMessage(err, "Suppression impossible") ??
                    "Suppression impossible"
                );
              })
              .finally(() => setBusy(false));
          }}
          sx={{ minHeight: 44, mr: { sm: "auto" } }}
        >
          {confirmDelete ? "Confirmer la suppression" : "Supprimer l’article"}
        </Button> : null}
        <Button onClick={onClose} sx={{ minHeight: 44 }}>
          Fermer
        </Button>
        <Button
          variant="contained"
          disabled={busy || !product || name.trim().length < 2}
          onClick={async () => {
            if (!product) return;
            const priceCents = centsFromEuros(price);
            const publicPriceCents = centsFromEuros(publicPrice);
            if (price.trim() && priceCents == null) {
              setError("Indiquez un prix club valide.");
              return;
            }
            if (publicPrice.trim() && publicPriceCents == null) {
              setError("Indiquez un prix public valide.");
              return;
            }
            setBusy(true);
            setError(null);
            try {
              await saveEquipmentProduct(
                {
                  name: name.trim(),
                  category,
                  description,
                  priceCents,
                  publicPriceCents,
                  variants,
                  active,
                  featured: product.featured,
                  partner: tracksStock ? partner : null,
                  tracksStock,
                },
                product.id
              );
              await onSaved();
              onClose();
            } catch (err) {
              setError(
                requestErrorMessage(err, "Enregistrement impossible") ??
                  "Enregistrement impossible"
              );
            } finally {
              setBusy(false);
            }
          }}
          sx={{ minHeight: 48 }}
        >
          Enregistrer
        </Button>
      </DialogActions>
    </ResponsiveDialog>
  );
}
