"use client";

import { Stack, TextField } from "@mui/material";
import {
  extractNationalDigitsForMask,
  formatFrenchPhoneMask,
} from "@/lib/club-registration/phone-fr";
import { normalizeLastNameOnInput } from "@/lib/shared/person-name-format";
import type { CampPersonFieldErrors } from "@/lib/camps/format-validation-errors";

export type CampEnrollmentPersonDraft = {
  firstName: string;
  lastName: string;
  birthDate: string;
  phone: string;
  email: string;
};

type Props = {
  person: CampEnrollmentPersonDraft;
  fieldErrors: CampPersonFieldErrors;
  onChange: (next: CampEnrollmentPersonDraft) => void;
  onClearError: (key: keyof CampPersonFieldErrors) => void;
  autoFocusFirst?: boolean;
};

export function CampEnrollmentPersonFields({
  person,
  fieldErrors,
  onChange,
  onClearError,
  autoFocusFirst = false,
}: Props) {
  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <TextField
          name="firstName"
          label="Prénom"
          value={person.firstName}
          onChange={(e) => {
            onClearError("firstName");
            onChange({ ...person, firstName: e.target.value });
          }}
          required
          fullWidth
          autoFocus={autoFocusFirst}
          error={Boolean(fieldErrors.firstName)}
          helperText={fieldErrors.firstName}
        />
        <TextField
          name="lastName"
          label="Nom"
          value={person.lastName}
          onChange={(e) => {
            onClearError("lastName");
            onChange({
              ...person,
              lastName: normalizeLastNameOnInput(e.target.value),
            });
          }}
          required
          fullWidth
          error={Boolean(fieldErrors.lastName)}
          helperText={fieldErrors.lastName}
        />
      </Stack>
      <TextField
        name="birthDate"
        label="Date de naissance"
        type="date"
        value={person.birthDate}
        onChange={(e) => {
          onClearError("birthDate");
          onChange({ ...person, birthDate: e.target.value });
        }}
        required
        fullWidth
        InputLabelProps={{ shrink: true }}
        error={Boolean(fieldErrors.birthDate)}
        helperText={fieldErrors.birthDate}
      />
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <TextField
          name="phone"
          label="Téléphone"
          value={person.phone}
          onChange={(e) => {
            onClearError("phone");
            const digits = extractNationalDigitsForMask(e.target.value);
            onChange({ ...person, phone: formatFrenchPhoneMask(digits) });
          }}
          required
          fullWidth
          placeholder="06 12 34 56 78"
          error={Boolean(fieldErrors.phone)}
          helperText={fieldErrors.phone}
        />
        <TextField
          name="email"
          label="E-mail"
          type="email"
          value={person.email}
          onChange={(e) => {
            onClearError("email");
            onChange({ ...person, email: e.target.value });
          }}
          required
          fullWidth
          error={Boolean(fieldErrors.email)}
          helperText={fieldErrors.email}
        />
      </Stack>
    </Stack>
  );
}
