"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Box, Button, Stack, Typography } from "@mui/material";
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
import { EquipmentStorefrontCatalogSkeleton } from "./EquipmentStorefrontSkeleton";
import {
  EquipmentShopFilters,
  type EquipmentAvailabilityFilter,
} from "./EquipmentShopFilters";
import { EquipmentShopCategoryTiles } from "./EquipmentShopCategoryTiles";
import { EquipmentShopChrome } from "./EquipmentShopChrome";
import { EquipmentShopHero } from "./EquipmentShopHero";

export function EquipmentStorefront() {
  const [products, setProducts] = useState<EquipmentPublicProduct[]>([]);
  const [categories, setCategories] = useState<EquipmentCategoryRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<EquipmentCategory | "all">("all");
  const [availability, setAvailability] =
    useState<EquipmentAvailabilityFilter>("all");
  const pendingSelectionScroll = useRef(false);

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
        if (
          availability === "inStock" &&
          !(product.tracksStock && product.inStock)
        ) {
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
        if (left.featured !== right.featured) return left.featured ? -1 : 1;
        const leftRank = left.tracksStock ? (left.inStock ? 0 : 2) : 1;
        const rightRank = right.tracksStock ? (right.inStock ? 0 : 2) : 1;
        if (leftRank !== rightRank) return leftRank - rightRank;
        return left.name.localeCompare(right.name, "fr");
      });
  }, [availability, category, products, query]);

  const hasFilters =
    query.trim().length > 0 || category !== "all" || availability !== "all";
  const featured = useMemo(
    () =>
      products
        .filter((product) => product.featured)
        .slice()
        .sort((left, right) => {
          if (Boolean(left.imageUrl) !== Boolean(right.imageUrl)) {
            return left.imageUrl ? -1 : 1;
          }
          return left.name.localeCompare(right.name, "fr");
        }),
    [products]
  );
  const showSelection = !hasFilters && featured.length > 0;
  const catalogProducts = showSelection
    ? filtered.filter((product) => !product.featured)
    : filtered;

  function scrollToSelection() {
    document.getElementById("selection")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function seeSelection() {
    if (hasFilters) {
      pendingSelectionScroll.current = true;
      clearFilters();
      return;
    }
    scrollToSelection();
  }

  useEffect(() => {
    if (!pendingSelectionScroll.current || !showSelection) return;
    pendingSelectionScroll.current = false;
    scrollToSelection();
  }, [showSelection]);

  function clearFilters() {
    setQuery("");
    setCategory("all");
    setAvailability("all");
  }

  return (
    <EquipmentShopChrome
      title="Boutique matériel"
      subtitle="Tarif adhérent, retrait au gymnase dès que c’est prêt."
      storefront
    >
      <Stack spacing={{ xs: 2, sm: 2.5 }}>
        <EquipmentShopHero
          onSeeSelection={featured.length > 0 ? seeSelection : undefined}
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
        {!error && !loading && products.length === 0 ? (
          <Alert severity="info">
            Le catalogue sera bientôt en ligne. Revenez un peu plus tard.
          </Alert>
        ) : null}
        {loading ? <EquipmentStorefrontCatalogSkeleton /> : null}
        {!loading && !error && products.length > 0 ? (
          <Stack spacing={{ xs: 1.25, sm: 1.5 }}>
            <EquipmentShopCategoryTiles
              categories={categories}
              products={products}
              category={category}
              onCategory={setCategory}
            />
            <EquipmentShopFilters
              query={query}
              availability={availability}
              onQuery={setQuery}
              onAvailability={setAvailability}
            />
            {showSelection ? (
              <Box
                id="selection"
                sx={{ scrollMarginTop: 88 }}
              >
                <Typography
                  component="h2"
                  sx={{
                    mb: { xs: 1.25, md: 1.25 },
                    fontSize: { xs: 22, md: 28 },
                    fontWeight: 800,
                    letterSpacing: "-0.01em",
                    lineHeight: 1.2,
                  }}
                >
                  La sélection
                </Typography>
                <Box sx={{ mx: { xs: -0.5, md: 0 } }}>
                  <EquipmentProductGrid products={featured} layout="selection" />
                </Box>
              </Box>
            ) : null}
            {showSelection && catalogProducts.length === 0 ? null : (
              <Stack spacing={0.5}>
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="baseline"
                  justifyContent="space-between"
                >
                  <Typography
                    component="h2"
                    id="catalogue"
                    sx={{
                      fontSize: { xs: 22, md: 28 },
                      fontWeight: 800,
                      letterSpacing: "-0.01em",
                      lineHeight: 1.2,
                    }}
                  >
                    {hasFilters ? "Résultats" : "Le catalogue"}
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography
                      sx={{
                        fontSize: 14,
                        fontWeight: 500,
                        color: "text.secondary",
                      }}
                    >
                      {catalogProducts.length} article
                      {catalogProducts.length > 1 ? "s" : ""}
                    </Typography>
                    {hasFilters ? (
                      <Button
                        size="small"
                        onClick={clearFilters}
                        sx={{ minHeight: 40 }}
                      >
                        Effacer les filtres
                      </Button>
                    ) : null}
                  </Stack>
                </Stack>
                <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
                  Prix adhérent · prix public barré s’il est plus élevé
                </Typography>
              </Stack>
            )}
            {!error && products.length > 0 && filtered.length === 0 ? (
              <Alert severity="info">
                Aucun article ne correspond à votre recherche. Essayez un autre
                nom ou un autre rayon.
              </Alert>
            ) : null}
            {catalogProducts.length > 0 ? (
              <EquipmentProductGrid products={catalogProducts} />
            ) : null}
          </Stack>
        ) : null}
      </Stack>
    </EquipmentShopChrome>
  );
}
