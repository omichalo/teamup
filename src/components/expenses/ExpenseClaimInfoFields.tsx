"use client";

import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { expensePayoutMethodLabel } from "@/lib/expenses/payout-labels";
import {
  EXPENSE_PAYOUT_METHODS,
  type ExpensePayoutMethod,
} from "@/lib/expenses/types";
import type { ExpenseFormState } from "./expense-form-types";

type Props = {
  form: ExpenseFormState;
  editable: boolean;
  busy: boolean;
  onChange: (patch: Partial<ExpenseFormState>) => void;
};

export function ExpenseClaimInfoFields({
  form,
  editable,
  busy,
  onChange,
}: Props) {
  return (
    <>
      <TextField
        label="Nom et prénom"
        required
        disabled={!editable || busy}
        value={form.submitterDisplayName}
        onChange={(e) => onChange({ submitterDisplayName: e.target.value })}
        helperText="Nom civil repris sur la note une fois soumise"
        autoComplete="name"
      />
      <TextField
        label="Mission / objet"
        required
        disabled={!editable || busy}
        value={form.mission}
        onChange={(e) => onChange({ mission: e.target.value })}
        placeholder="Ex. Tournoi jeunes, achat matériel secrétariat…"
        multiline
        minRows={2}
      />
      <TextField
        label="Lieu"
        required
        disabled={!editable || busy}
        value={form.location}
        onChange={(e) => onChange({ location: e.target.value })}
      />
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <FormControl fullWidth required disabled={!editable || busy}>
          <InputLabel id="payout-method-label" shrink>
            Remboursement souhaité
          </InputLabel>
          <Select
            labelId="payout-method-label"
            label="Remboursement souhaité"
            displayEmpty
            value={form.payoutMethodPreferred}
            onChange={(e) =>
              onChange({
                payoutMethodPreferred: e.target
                  .value as ExpenseFormState["payoutMethodPreferred"],
              })
            }
            renderValue={(selected) =>
              selected ? (
                expensePayoutMethodLabel(selected as ExpensePayoutMethod)
              ) : (
                <em>Choisir…</em>
              )
            }
          >
            <MenuItem value="" disabled>
              <em>Choisir…</em>
            </MenuItem>
            {EXPENSE_PAYOUT_METHODS.map((method) => (
              <MenuItem key={method} value={method}>
                {expensePayoutMethodLabel(method)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField
          fullWidth
          label="Précision pour le remboursement"
          disabled={!editable || busy}
          value={form.payoutNote}
          onChange={(e) => onChange({ payoutNote: e.target.value })}
          helperText="Optionnel — ex. RIB déjà connu du club"
        />
      </Stack>
    </>
  );
}
