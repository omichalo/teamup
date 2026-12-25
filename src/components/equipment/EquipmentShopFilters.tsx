"use client";

import { Chip, InputAdornment, Stack, TextField } from "@mui/material";
import Search from "@mui/icons-material/Search";

export type EquipmentAvailabilityFilter = "all" | "inStock" | "order";

const AVAILABILITY_LABELS: Record<EquipmentAvailabilityFilter, string> = {
  all: "Tous les articles",
  inStock: "En stock",
  order: "À commander",
};

const CHIP_SX = { minHeight: 44, flexShrink: 0, fontWeight: 600 };

const CHIP_ROW_SX = {
  flexWrap: { xs: "nowrap", sm: "wrap" },
  overflowX: { xs: "auto", sm: "visible" },
  pb: { xs: 0.5, sm: 0 },
  mx: { xs: -0.5, sm: 0 },
  px: { xs: 0.5, sm: 0 },
  WebkitOverflowScrolling: "touch",
} as const;

export function EquipmentShopFilters({
  query,
  availability,
  onQuery,
  onAvailability,
}: {
  query: string;
  availability: EquipmentAvailabilityFilter;
  onQuery: (value: string) => void;
  onAvailability: (value: EquipmentAvailabilityFilter) => void;
}) {
  return (
    <Stack spacing={1.25}>
      <TextField
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        placeholder="Rechercher un bois, un revêtement…"
        inputProps={{ "aria-label": "Rechercher un article" }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Search sx={{ fontSize: 20, color: "text.secondary" }} />
            </InputAdornment>
          ),
        }}
        sx={{
          "& .MuiOutlinedInput-root": {
            height: 48,
            bgcolor: "#ffffff",
            borderRadius: 1.5,
          },
        }}
      />
      <Stack direction="row" spacing={1} useFlexGap sx={CHIP_ROW_SX}>
        {(Object.keys(AVAILABILITY_LABELS) as EquipmentAvailabilityFilter[]).map(
          (item) => {
            const selected = availability === item;
            return (
              <Chip
                key={item}
                label={AVAILABILITY_LABELS[item]}
                onClick={() => onAvailability(item)}
                sx={{
                  ...CHIP_SX,
                  bgcolor: selected ? "primary.main" : "#ffffff",
                  color: selected ? "common.white" : "text.primary",
                  border: 1,
                  borderColor: selected
                    ? "primary.main"
                    : "rgba(40,48,109,0.12)",
                  "&:hover": {
                    bgcolor: selected ? "primary.dark" : "#ffffff",
                  },
                }}
              />
            );
          }
        )}
      </Stack>
    </Stack>
  );
}
