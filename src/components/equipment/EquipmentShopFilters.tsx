"use client";

import { Chip, InputAdornment, Stack, TextField } from "@mui/material";
import Search from "@mui/icons-material/Search";
import { FilterCard } from "@/components/ui";
import type {
  EquipmentCategory,
  EquipmentCategoryRecord,
} from "@/lib/equipment/types";

export type EquipmentAvailabilityFilter = "all" | "inStock" | "order";

const AVAILABILITY_LABELS: Record<EquipmentAvailabilityFilter, string> = {
  all: "Tous les articles",
  inStock: "En stock",
  order: "À commander",
};

const CHIP_SX = { minHeight: 40 };

export function EquipmentShopFilters({
  query,
  category,
  availability,
  categories,
  onQuery,
  onCategory,
  onAvailability,
}: {
  query: string;
  category: EquipmentCategory | "all";
  availability: EquipmentAvailabilityFilter;
  categories: EquipmentCategoryRecord[];
  onQuery: (value: string) => void;
  onCategory: (value: EquipmentCategory | "all") => void;
  onAvailability: (value: EquipmentAvailabilityFilter) => void;
}) {
  return (
    <FilterCard marginBottom={0} cardContentSx={{ pt: 2, pb: 2 }}>
      <Stack spacing={1.5}>
        <TextField
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          label="Rechercher un article"
          placeholder="Bois, revêtement, raquette…"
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
            onClick={() => onCategory("all")}
            sx={CHIP_SX}
          />
          {categories.map((item) => (
            <Chip
              key={item.id}
              label={item.label}
              color={category === item.id ? "primary" : "default"}
              onClick={() => onCategory(item.id)}
              sx={CHIP_SX}
            />
          ))}
        </Stack>
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
          {(Object.keys(AVAILABILITY_LABELS) as EquipmentAvailabilityFilter[]).map(
            (item) => (
              <Chip
                key={item}
                label={AVAILABILITY_LABELS[item]}
                color={availability === item ? "secondary" : "default"}
                variant={availability === item ? "filled" : "outlined"}
                onClick={() => onAvailability(item)}
                sx={CHIP_SX}
              />
            )
          )}
        </Stack>
      </Stack>
    </FilterCard>
  );
}
