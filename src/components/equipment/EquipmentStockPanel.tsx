"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Search from "@mui/icons-material/Search";
import { FilterCard, SectionCard } from "@/components/ui";
import type {
  EquipmentCategoryRecord,
  EquipmentPublicProduct,
  EquipmentStockMovement,
  EquipmentStockRecord,
} from "@/lib/equipment/types";
import { formatVariantLabel } from "@/lib/equipment/variants";
import {
  fetchEquipmentCategories,
  fetchEquipmentMovements,
  fetchEquipmentProducts,
  fetchEquipmentStock,
} from "./equipment-api";
import { EquipmentStockPanelSkeleton } from "./EquipmentPanelSkeletons";
import { EquipmentProductVisual } from "./EquipmentProductVisual";
import {
  EquipmentStockMoveDialog,
  type EquipmentStockMoveMode,
} from "./EquipmentStockMoveDialog";
import { requestErrorMessage } from "@/lib/http/user-facing-error";

const MOVEMENT_LABELS: Record<EquipmentStockMovement["kind"], string> = {
  inbound: "Entrée",
  outbound: "Sortie",
  adjust: "Ajustement",
  reserve: "Réservation",
  release: "Libération",
};

function fallbackVariantLabel(variantId: string): string {
  if (!variantId || variantId === "default") return "Standard";
  return variantId.replace(/__/g, " · ");
}

function stockLabel(
  products: EquipmentPublicProduct[],
  productId: string,
  variantId: string
): string {
  const product = products.find((item) => item.id === productId);
  const variant = product?.variants.find((item) => item.id === variantId);
  const variantLabel = variant
    ? formatVariantLabel(variant)
    : fallbackVariantLabel(variantId);
  return `${product?.name ?? productId} · ${variantLabel}`;
}

export function EquipmentStockPanel() {
  const [products, setProducts] = useState<EquipmentPublicProduct[]>([]);
  const [categories, setCategories] = useState<EquipmentCategoryRecord[]>([]);
  const [stock, setStock] = useState<EquipmentStockRecord[]>([]);
  const [movements, setMovements] = useState<EquipmentStockMovement[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [scope, setScope] = useState<"stocked" | "all">("stocked");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [moveMode, setMoveMode] = useState<EquipmentStockMoveMode | null>(null);
  const [moveProductId, setMoveProductId] = useState("");
  const [moveVariantId, setMoveVariantId] = useState("default");
  const [moveAvailable, setMoveAvailable] = useState(0);

  async function reload() {
    const [nextProducts, nextCategories, nextStock, nextMovements] =
      await Promise.all([
        fetchEquipmentProducts("manage"),
        fetchEquipmentCategories("manage"),
        fetchEquipmentStock(),
        fetchEquipmentMovements(),
      ]);
    setProducts(nextProducts.filter((product) => product.tracksStock));
    setCategories(nextCategories.filter((item) => !item.archived));
    setStock(nextStock);
    setMovements(nextMovements);
  }

  useEffect(() => {
    let cancelled = false;
    reload()
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = requestErrorMessage(err, "Stock indisponible");
        if (message) setError(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const rows = useMemo(() => {
    const bySku = new Map(stock.map((row) => [row.sku, row]));
    const built = products.flatMap((product) =>
      product.variants.map((variant) => {
        const sku = `${product.id}__${variant.id}`;
        const record = bySku.get(sku);
        return {
          sku,
          productId: product.id,
          variantId: variant.id,
          category: product.category,
          available: record?.available ?? 0,
          reserved: record?.reserved ?? 0,
        };
      })
    );
    const q = query.trim().toLowerCase();
    return built.filter((row) => {
      if (category !== "all" && row.category !== category) return false;
      if (scope === "stocked" && row.available <= 0 && row.reserved <= 0) {
        return false;
      }
      if (!q) return true;
      return stockLabel(products, row.productId, row.variantId)
        .toLowerCase()
        .includes(q);
    });
  }, [category, products, query, scope, stock]);

  function openMove(
    mode: EquipmentStockMoveMode,
    productId?: string,
    variantId?: string,
    available?: number
  ) {
    const fallback = products[0];
    const nextProductId = productId ?? fallback?.id ?? "";
    const nextVariantId = variantId ?? fallback?.variants[0]?.id ?? "default";
    const record = stock.find((item) => item.productId === nextProductId && item.variantId === nextVariantId);
    setMoveProductId(nextProductId);
    setMoveVariantId(nextVariantId);
    setMoveAvailable(
      available ?? record?.available ?? 0
    );
    setMoveMode(mode);
  }

  if (loading) {
    return <EquipmentStockPanelSkeleton />;
  }

  return (
    <Stack spacing={2}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <FilterCard marginBottom={0}>
        <Stack spacing={1.5}>
          <TextField
            label="Rechercher un article en stock"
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
            {categories.map((item) => (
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
            <Chip
              label="En stock"
              color={scope === "stocked" ? "secondary" : "default"}
              variant={scope === "stocked" ? "filled" : "outlined"}
              onClick={() => setScope("stocked")}
              sx={{ minHeight: 40 }}
            />
            <Chip
              label="Tous les articles suivis"
              color={scope === "all" ? "secondary" : "default"}
              variant={scope === "all" ? "filled" : "outlined"}
              onClick={() => setScope("all")}
              sx={{ minHeight: 40 }}
            />
          </Stack>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
            <Button
              variant="contained"
              onClick={() => openMove("inbound")}
              sx={{ minHeight: 48, width: { xs: "100%", sm: "auto" } }}
            >
              Entrée en stock
            </Button>
            <Button
              variant="outlined"
              onClick={() => openMove("set")}
              sx={{ minHeight: 48, width: { xs: "100%", sm: "auto" } }}
            >
              Inventaire
            </Button>
          </Stack>
        </Stack>
      </FilterCard>
      <SectionCard
        title="Stock actuel"
        description="Ajoutez une quantité reçue hors commande, ou indiquez la quantité comptée lors d’un inventaire."
      >
        <Stack spacing={1}>
          {rows.length === 0 ? (
            <Alert severity="info">
              {query.trim()
                ? "Aucun article ne correspond à cette recherche."
                : "Aucun article en stock au club."}
            </Alert>
          ) : (
            rows.map((row) => {
              const product = products.find((item) => item.id === row.productId);
              return (
              <Paper
                key={row.sku}
                variant="outlined"
                sx={{
                  px: 1.5,
                  py: 1.25,
                  transition: "border-color 120ms ease, box-shadow 120ms ease",
                  "&:hover": {
                    borderColor: "primary.main",
                    boxShadow: "0 0 0 1px rgba(40,48,109,0.16)",
                  },
                }}
              >
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1}
                  justifyContent="space-between"
                  alignItems={{ sm: "center" }}
                >
                  <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        flexShrink: 0,
                        overflow: "hidden",
                        borderRadius: 1.5,
                        border: 1,
                        borderColor: "divider",
                      }}
                    >
                      <EquipmentProductVisual
                        category={product?.category ?? "accessoires"}
                        {...(product?.categoryLabel
                          ? { categoryLabel: product.categoryLabel }
                          : {})}
                        imageUrl={product?.imageUrl ?? null}
                        name={product?.name ?? row.productId}
                        size="thumb"
                        height={48}
                      />
                    </Box>
                    <Typography variant="body2" fontWeight={600} sx={{ wordBreak: "break-word" }}>
                      {stockLabel(products, row.productId, row.variantId)}
                    </Typography>
                  </Stack>
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1}
                    alignItems={{ sm: "center" }}
                  >
                    <Stack direction="row" spacing={1}>
                      <Chip size="small" label={`Dispo ${row.available}`} />
                      <Chip
                        size="small"
                        color={row.reserved > 0 ? "warning" : "default"}
                        variant="outlined"
                        label={`Réservé ${row.reserved}`}
                      />
                    </Stack>
                    <Button
                      variant="outlined"
                      onClick={() =>
                        openMove(
                          "inbound",
                          row.productId,
                          row.variantId,
                          row.available
                        )
                      }
                      sx={{ minHeight: 44 }}
                    >
                      Entrée
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() =>
                        openMove(
                          "set",
                          row.productId,
                          row.variantId,
                          row.available
                        )
                      }
                      sx={{ minHeight: 44 }}
                    >
                      Inventaire
                    </Button>
                  </Stack>
                </Stack>
              </Paper>
              );
            })
          )}
        </Stack>
      </SectionCard>
      <SectionCard title="Mouvements">
        <Stack spacing={0.75}>
          {movements.length === 0 ? (
            <Typography color="text.secondary">
              Aucun mouvement pour le moment.
            </Typography>
          ) : (
            movements.map((row) => (
              <Typography key={row.id} variant="body2">
                {MOVEMENT_LABELS[row.kind]} · {row.quantity} ·{" "}
                {stockLabel(products, row.productId, row.variantId)} · {row.reason}
              </Typography>
            ))
          )}
        </Stack>
      </SectionCard>
      <EquipmentStockMoveDialog
        open={moveMode != null}
        mode={moveMode ?? "inbound"}
        products={products}
        stock={stock}
        initialProductId={moveProductId}
        initialVariantId={moveVariantId}
        initialAvailable={moveAvailable}
        onClose={() => setMoveMode(null)}
        onSaved={async () => {
          await reload();
        }}
      />
    </Stack>
  );
}
