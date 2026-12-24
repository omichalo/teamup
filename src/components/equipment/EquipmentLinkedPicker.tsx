"use client";

import { MenuItem, TextField } from "@mui/material";
import type { EquipmentBeneficiary } from "@/lib/equipment/resolve-beneficiary";
import type { EquipmentActingBeneficiary } from "./use-equipment-cart";

function beneficiaryLabel(
  item: EquipmentBeneficiary,
  beneficiaries: EquipmentBeneficiary[]
): string {
  const duplicates = beneficiaries.filter((entry) => entry.name === item.name);
  if (duplicates.length < 2 || !item.email) return item.name;
  return `${item.name} · ${item.email}`;
}

export function EquipmentLinkedPicker({
  beneficiaries,
  acting,
  onChange,
}: {
  beneficiaries: EquipmentBeneficiary[];
  acting: EquipmentActingBeneficiary | null;
  onChange: (value: EquipmentActingBeneficiary | null) => void;
}) {
  const selectable = beneficiaries
    .filter(
      (item): item is EquipmentBeneficiary & { registrationId: string } =>
        Boolean(item.registrationId)
    )
    .slice()
    .sort((left, right) => left.name.localeCompare(right.name, "fr"));
  const value = acting?.registrationId ?? "";

  return (
    <TextField
      select
      fullWidth
      label="Pour qui est la commande ?"
      helperText="Choisissez l’adhérent concerné."
      value={value}
      SelectProps={{
        displayEmpty: true,
        renderValue: (selected) => {
          if (!selected) return "Choisir un adhérent";
          const match = selectable.find(
            (item) => item.registrationId === selected
          );
          return match
            ? beneficiaryLabel(match, selectable)
            : "Choisir un adhérent";
        },
      }}
      onChange={(event) => {
        const registrationId = event.target.value;
        const match = selectable.find(
          (item) => item.registrationId === registrationId
        );
        onChange(
          match
            ? { registrationId: match.registrationId, name: match.name }
            : null
        );
      }}
    >
      {selectable.map((item) => (
        <MenuItem key={item.registrationId} value={item.registrationId}>
          {beneficiaryLabel(item, selectable)}
        </MenuItem>
      ))}
    </TextField>
  );
}
