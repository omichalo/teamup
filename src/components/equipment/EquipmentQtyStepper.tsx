"use client";

import { Box, IconButton, Typography } from "@mui/material";
import Add from "@mui/icons-material/Add";
import Remove from "@mui/icons-material/Remove";

export function EquipmentQtyStepper({
  value,
  min = 1,
  max = 20,
  onChange,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
}) {
  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "center",
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
        bgcolor: "background.paper",
        overflow: "hidden",
      }}
    >
      <IconButton
        aria-label="Diminuer la quantité"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        sx={{ width: 44, height: 44, borderRadius: 0 }}
      >
        <Remove fontSize="small" />
      </IconButton>
      <Typography
        fontWeight={700}
        sx={{ minWidth: 28, textAlign: "center", px: 0.5 }}
        aria-live="polite"
      >
        {value}
      </Typography>
      <IconButton
        aria-label="Augmenter la quantité"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        sx={{ width: 44, height: 44, borderRadius: 0 }}
      >
        <Add fontSize="small" />
      </IconButton>
    </Box>
  );
}
