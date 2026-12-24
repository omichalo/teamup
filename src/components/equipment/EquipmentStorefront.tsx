"use client";

import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Stack, Typography } from "@mui/material";
import type {
  EquipmentCategory,
  EquipmentCategoryRecord,
  EquipmentPublicProduct,
} from "@/lib/equipment/types";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import {
  fetchEquipmentCategories,
  fetchEquipmentProducts,
} from "./equipment-api";
import { EquipmentProductGrid } from "./EquipmentProductGrid";
import { EquipmentProductGridSkeleton } from "./EquipmentRouteSkeletons";
import {
  EquipmentShopFilters,
  type EquipmentAvailabilityFilter,
} from "./EquipmentShopFilters";
import { EquipmentShopChrome } from "./EquipmentShopChrome";
import { EquipmentShopTrust } from "./EquipmentShopTrust";

export function EquipmentStorefront() {
  const [products, setProducts] = useState<EquipmentPublicProduct[]>([]);
  const [categories, setCategories] = useState<EquipmentCategoryRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<EquipmentCategory | "all">("all");
  const [availability, setAvailability] =
    useState<EquipmentAvailabilityFilter>("all");

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchEquipmentProducts(), fetchEquipmentCategories()])
      .then(([nextProducts, nextCategories]) => {
        if (cancelled) return;
        setProducts(nextProducts);
        setCategories(nextCategories);
      })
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
    return products
      .filter((product) => {
        if (category !== "all" && product.category !== category) return false;
        if (availability === "inStock" && !(product.tracksStock && product.inStock)) {
          return false;
        }
        if (
          availability === "order" &&
          !(product.tracksStock && !product.inStock)
        ) {
          return false;
        }
        if (!q) return true;
        return (
          product.name.toLowerCase().includes(q) ||
          (product.partner?.sku ?? "").toLowerCase().includes(q)
        );
      })
      .slice()
      .sort((left, right) => {
        const leftRank = left.tracksStock ? (left.inStock ? 0 : 2) : 1;
        const rightRank = right.tracksStock ? (right.inStock ? 0 : 2) : 1;
        if (leftRank !== rightRank) return leftRank - rightRank;
        return left.name.localeCompare(right.name, "fr");
      });
  }, [availability, category, products, query]);

  const hasFilters =
    query.trim().length > 0 || category !== "all" || availability !== "all";

  return (
    <EquipmentShopChrome
      title="Boutique matériel"
      subtitle="Le matériel du club, au tarif adhérent. Vous le retirez au gymnase dès qu’il est prêt."
    >
      {error ? <Alert severity="error">{error}</Alert> : null}
      {!error && !loading && products.length === 0 ? (
        <Alert severity="info">
          Le catalogue sera bientôt en ligne. Revenez un peu plus tard.
        </Alert>
      ) : null}
      <Stack spacing={2}>
        <EquipmentShopTrust />
        <EquipmentShopFilters
          query={query}
          category={category}
          availability={availability}
          categories={categories}
          onQuery={setQuery}
          onCategory={setCategory}
          onAvailability={setAvailability}
        />
        {loading ? <EquipmentProductGridSkeleton /> : null}
        {!loading && !error && products.length > 0 ? (
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1}
            alignItems={{ sm: "center" }}
            justifyContent="space-between"
          >
            <Typography color="text.secondary" fontWeight={600}>
              {filtered.length} article{filtered.length > 1 ? "s" : ""}
            </Typography>
            {hasFilters ? (
              <Button
                size="small"
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                  setAvailability("all");
                }}
                sx={{ minHeight: 40, alignSelf: { xs: "flex-start", sm: "auto" } }}
              >
                Effacer les filtres
              </Button>
            ) : null}
          </Stack>
        ) : null}
        {!loading && !error && products.length > 0 && filtered.length === 0 ? (
          <Alert severity="info">
            Aucun article ne correspond à votre recherche. Essayez un autre nom ou
            un autre rayon.
          </Alert>
        ) : null}
        {!loading && filtered.length > 0 ? (
          <EquipmentProductGrid products={filtered} />
        ) : null}
      </Stack>
    </EquipmentShopChrome>
  );
}
