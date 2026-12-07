"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import InputAdornment from "@mui/material/InputAdornment";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { expenseCategoryLabel } from "@/lib/expenses/categories";
import { EXPENSE_CATEGORIES, type ExpenseClaim } from "@/lib/expenses/types";
import { ExpenseAttachmentPickers } from "./ExpenseAttachmentPickers";
import { ExpenseAttachmentPreview } from "./ExpenseAttachmentPreview";
import type { ExpenseLineFormState } from "./expense-form-types";

type Props = {
  index: number;
  line: ExpenseLineFormState;
  claim: ExpenseClaim | null;
  editable: boolean;
  busy: boolean;
  canRemove: boolean;
  onChange: (patch: Partial<ExpenseLineFormState>) => void;
  onRemove: () => void;
  onUpload: (file: File | null) => void;
  onRemoveAttachment?: (attachmentId: string) => void;
};

export function ExpenseLineFields({
  index,
  line,
  claim,
  editable,
  busy,
  canRemove,
  onChange,
  onRemove,
  onUpload,
  onRemoveAttachment,
}: Props) {
  const hasAttachment = line.attachmentIds.length > 0;

  return (
    <Box
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
        p: { xs: 1.5, sm: 2 },
        bgcolor: (theme) =>
          theme.palette.mode === "light" ? "grey.50" : "action.hover",
      }}
    >
      <Stack spacing={1.75}>
        <Typography
          variant="overline"
          color="text.secondary"
          sx={{ letterSpacing: "0.08em" }}
        >
          Dépense {index + 1}
        </Typography>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <TextField
            label="Date"
            type="date"
            required
            InputLabelProps={{ shrink: true }}
            disabled={!editable || busy}
            value={line.spentOn}
            onChange={(e) => onChange({ spentOn: e.target.value })}
            fullWidth
          />
          <FormControl fullWidth required disabled={!editable || busy}>
            <InputLabel id={`cat-${line.id}`} shrink>
              Catégorie
            </InputLabel>
            <Select
              labelId={`cat-${line.id}`}
              label="Catégorie"
              displayEmpty
              value={line.category}
              onChange={(e) =>
                onChange({
                  category: e.target.value as ExpenseLineFormState["category"],
                })
              }
              renderValue={(selected) =>
                selected ? (
                  expenseCategoryLabel(
                    selected as Exclude<ExpenseLineFormState["category"], "">
                  )
                ) : (
                  <em>Choisir…</em>
                )
              }
            >
              <MenuItem value="" disabled>
                <em>Choisir…</em>
              </MenuItem>
              {EXPENSE_CATEGORIES.map((cat) => (
                <MenuItem key={cat} value={cat}>
                  {expenseCategoryLabel(cat)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
        <TextField
          label="Libellé"
          required
          disabled={!editable || busy}
          value={line.label}
          onChange={(e) => onChange({ label: e.target.value })}
          placeholder="Ex. tickets péage, matériel bureau…"
        />
        <TextField
          label="Montant payé (TTC)"
          required
          disabled={!editable || busy}
          value={line.amountTtcEuros}
          onChange={(e) => onChange({ amountTtcEuros: e.target.value })}
          inputMode="decimal"
          placeholder="0,00"
          helperText="Montant figurant sur le justificatif"
          InputProps={{
            endAdornment: <InputAdornment position="end">€</InputAdornment>,
          }}
          sx={{ maxWidth: { sm: 260 } }}
        />
        {editable ? (
          <ExpenseAttachmentPickers
            hasAttachment={hasAttachment}
            busy={busy}
            onUpload={onUpload}
          />
        ) : null}
        {claim ? (
          <ExpenseAttachmentPreview
            claimId={claim.id}
            attachments={line.attachmentIds
              .map((attId) => claim.attachments.find((a) => a.id === attId))
              .filter((att): att is NonNullable<typeof att> => Boolean(att))}
            canRemove={Boolean(editable && onRemoveAttachment)}
            busy={busy}
            {...(onRemoveAttachment
              ? { onRemove: onRemoveAttachment }
              : {})}
          />
        ) : null}
        {editable && canRemove ? (
          <Button color="inherit" disabled={busy} onClick={onRemove}>
            Retirer cette dépense
          </Button>
        ) : null}
      </Stack>
    </Box>
  );
}
