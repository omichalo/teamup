"use client";

import { useEffect, useMemo, useState } from "react";
import { Autocomplete, Stack, TextField, Typography } from "@mui/material";
import { fetchEquipmentMembers } from "./equipment-api";
import type { EquipmentActingBeneficiary } from "./use-equipment-cart";
import type { EquipmentMemberHit } from "@/lib/equipment/member-catalog";

export function EquipmentMemberPicker({
  acting,
  onChange,
}: {
  acting: EquipmentActingBeneficiary | null;
  onChange: (value: EquipmentActingBeneficiary | null) => void;
}) {
  const [members, setMembers] = useState<EquipmentMemberHit[]>([]);
  useEffect(() => {
    fetchEquipmentMembers()
      .then(setMembers)
      .catch(() => setMembers([]));
  }, []);
  const value = useMemo(
    () =>
      members.find((member) => member.registrationId === acting?.registrationId) ??
      null,
    [acting?.registrationId, members]
  );
  return (
    <Autocomplete
      options={members}
      value={value}
      onChange={(_event, next) =>
        onChange(
          next
            ? { registrationId: next.registrationId, name: next.displayName }
            : null
        )
      }
      getOptionLabel={(option) => option.displayName}
      getOptionKey={(option) => option.registrationId}
      isOptionEqualToValue={(option, selected) =>
        option.registrationId === selected.registrationId
      }
      renderOption={(props, option) => {
        const { key, ...rest } = props;
        return (
          <li key={key} {...rest}>
            <Stack spacing={0}>
              <Typography variant="body2">{option.displayName}</Typography>
              {option.email ? (
                <Typography variant="caption" color="text.secondary">
                  {option.email}
                </Typography>
              ) : null}
            </Stack>
          </li>
        );
      }}
      renderInput={(params) => {
        const { size, InputLabelProps, ...restParams } = params;
        void size;
        void InputLabelProps;
        return (
          <TextField
            {...restParams}
            label="Commander pour un adhérent"
            placeholder="Rechercher un nom"
            helperText="Laissez vide pour commander pour vous."
          />
        );
      }}
    />
  );
}
