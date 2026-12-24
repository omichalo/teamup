"use client";

import { MenuItem, TextField } from "@mui/material";
import type { EquipmentPickupSite } from "@/lib/equipment/types";

export function EquipmentPickupSiteField({
  sites,
  value,
  onChange,
  disabled,
}: {
  sites: EquipmentPickupSite[];
  value: string;
  onChange: (siteId: string) => void;
  disabled?: boolean;
}) {
  return (
    <TextField
      select
      required
      fullWidth
      label="Site de retrait"
      value={value}
      disabled={disabled || sites.length === 0}
      onChange={(event) => onChange(event.target.value)}
      helperText={
        value
          ? "La commande sera disponible dans ce gymnase."
          : "Choisissez le gymnase où la commande sera disponible."
      }
      SelectProps={{
        MenuProps: {
          PaperProps: { sx: { maxWidth: "min(100vw - 32px, 420px)" } },
        },
      }}
      sx={{
        "& .MuiSelect-select.MuiSelect-outlined": {
          whiteSpace: "normal",
          textOverflow: "clip",
          overflow: "visible",
          lineHeight: 1.3,
          minHeight: 24,
        },
      }}
    >
      <MenuItem value="">
        <em>Choisir un gymnase</em>
      </MenuItem>
      {sites.map((site) => (
        <MenuItem key={site.id} value={site.id}>
          {site.displayLabel}
        </MenuItem>
      ))}
    </TextField>
  );
}
