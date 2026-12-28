"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  InputAdornment,
  Stack,
  TextField,
} from "@mui/material";
import Search from "@mui/icons-material/Search";
import Add from "@mui/icons-material/Add";
import type {
  EquipmentCategoryRecord,
  EquipmentPublicProduct,
} from "@/lib/equipment/types";
import {
  fetchEquipmentCategories,
  fetchEquipmentProducts,
  saveEquipmentProduct,
} from "./equipment-api";
import { EquipmentCatalogAddDialog } from "./EquipmentCatalogAddDialog";
import { EquipmentCatalogCategoriesDialog } from "./EquipmentCatalogCategoriesDialog";
import { EquipmentCatalogEditDialog } from "./EquipmentCatalogEditDialog";
import { EquipmentCatalogPhotoBar } from "./EquipmentCatalogPhotoBar";
import { EquipmentCatalogPanelSkeleton } from "./EquipmentPanelSkeletons";
import { EquipmentCatalogRow } from "./EquipmentCatalogRow";
import { EquipmentPartnerAttachDialog } from "./EquipmentPartnerAttachDialog";
import { FilterCard } from "@/components/ui";
import { requestErrorMessage } from "@/lib/http/user-facing-error";

type CatalogFilter = "all" | "shop" | "hidden" | "unpriced" | "unattached";

export function EquipmentCatalogPanel() {
  const [products, setProducts] = useState<EquipmentPublicProduct[]>([]);
  const [categories, setCategories] = useState<EquipmentCategoryRecord[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [filter, setFilter] = useState<CatalogFilter>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [attachProduct, setAttachProduct] =
    useState<EquipmentPublicProduct | null>(null);
  const [editProduct, setEditProduct] =
    useState<EquipmentPublicProduct | null>(null);

  async function reload() {
    const [nextProducts, nextCategories] = await Promise.all([
      fetchEquipmentProducts("manage"),
      fetchEquipmentCategories("manage"),
    ]);
    setProducts(nextProducts);
    setCategories(nextCategories);
    setEditProduct((current) =>
      current
        ? (nextProducts.find((product) => product.id === current.id) ?? null)
        : null
    );
    return nextProducts;
  }

  useEffect(() => {
    let cancelled = false;
    reload()
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = requestErrorMessage(err, "Catalogue indisponible");
        if (message) setError(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((product) => {
      if (category !== "all" && product.category !== category) return false;
      if (filter === "shop" && !(product.active && product.priceCents != null)) {
        return false;
      }
      if (filter === "hidden" && product.active && product.priceCents != null) {
        return false;
      }
      if (filter === "unpriced" && product.priceCents != null) return false;
      if (
        filter === "unattached" &&
        (!product.tracksStock || product.partner)
      ) {
        return false;
      }
      return (
        product.name.toLowerCase().includes(q) ||
        (product.partner?.sku ?? "").toLowerCase().includes(q)
      );
    });
  }, [category, filter, products, query]);
  const missingPhotos = products.filter((product) => !product.imageUrl).length;
  const activeCategories = categories.filter((item) => !item.archived);

  return (
    <Stack spacing={2}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {message ? <Alert severity="info">{message}</Alert> : null}
      <FilterCard marginBottom={0} cardContentSx={{ pt: 2.5, pb: 2.5 }}>
        <Stack spacing={1.5}>
          <TextField
            label="Rechercher un article"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            fullWidth
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
          />
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
            <Chip
              label="Tous les rayons"
              color={category === "all" ? "primary" : "default"}
              onClick={() => setCategory("all")}
              sx={{ minHeight: 40 }}
            />
            {activeCategories.map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                color={category === item.id ? "primary" : "default"}
                onClick={() => setCategory(item.id)}
                sx={{ minHeight: 40 }}
              />
            ))}
          </Stack>
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
            {(
              [
                ["all", "Tous"],
                ["shop", "En boutique"],
                ["hidden", "Masqués"],
                ["unpriced", "Sans prix"],
                ["unattached", "Sans partenaire"],
              ] as const
            ).map(([value, label]) => (
              <Chip
                key={value}
                label={label}
                color={filter === value ? "secondary" : "default"}
                variant={filter === value ? "filled" : "outlined"}
                onClick={() => setFilter(value)}
                sx={{ minHeight: 40 }}
              />
            ))}
          </Stack>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1}
            useFlexGap
          >
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => setAddOpen(true)}
              sx={{ minHeight: 48, width: { xs: "100%", sm: "auto" } }}
            >
              Ajouter un article
            </Button>
            <Button
              variant="outlined"
              onClick={() => setCategoriesOpen(true)}
              sx={{ minHeight: 48, width: { xs: "100%", sm: "auto" } }}
            >
              Gérer les rayons
            </Button>
          </Stack>
        </Stack>
      </FilterCard>
      {loading ? <EquipmentCatalogPanelSkeleton /> : null}
      {!loading && !error ? (
        <EquipmentCatalogPhotoBar
          missingCount={missingPhotos}
          onImported={async () => {
            await reload();
          }}
        />
      ) : null}
      {!loading && !error ? (
        <Alert severity="info">
          {filtered.length} article{filtered.length > 1 ? "s" : ""}
          {query.trim()
            ? filtered.length > 1
              ? " correspondent à votre recherche"
              : " correspond à votre recherche"
            : " dans le catalogue club"}
          . Un article sans prix club reste masqué en boutique.
        </Alert>
      ) : null}
      <Box sx={{ display: "grid", gap: 1.25 }}>
        {!loading
          ? filtered.map((product) => (
              <EquipmentCatalogRow
                key={product.id}
                product={product}
                onToggleActive={async (active) => {
                  await saveEquipmentProduct({ ...product, active }, product.id);
                  await reload();
                }}
                onEdit={() => setEditProduct(product)}
              />
            ))
          : null}
      </Box>
      <EquipmentCatalogAddDialog
        open={addOpen}
        categories={activeCategories}
        onClose={() => setAddOpen(false)}
        onSaved={async () => {
          await reload();
        }}
        onMessage={setMessage}
      />
      <EquipmentCatalogEditDialog
        product={editProduct}
        categories={categories}
        onClose={() => setEditProduct(null)}
        onSaved={async () => {
          await reload();
          setMessage("Article mis à jour.");
        }}
        onDeleted={async () => {
          await reload();
          setMessage("Article supprimé.");
        }}
        onAttach={() => {
          if (!editProduct) return;
          setAttachProduct(editProduct);
        }}
      />
      <EquipmentCatalogCategoriesDialog
        open={categoriesOpen}
        onClose={() => setCategoriesOpen(false)}
        onChanged={async () => {
          await reload();
        }}
      />
      <EquipmentPartnerAttachDialog
        product={attachProduct}
        onClose={() => setAttachProduct(null)}
        onAttached={async () => {
          await reload();
          setMessage(
            "Fiche RG Sport rattachée. Photos, description, référence et prix public mis à jour."
          );
        }}
      />
    </Stack>
  );
}
