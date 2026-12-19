"use client";

import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Alert from "@mui/material/Alert";
import { ResponsiveDialog } from "@/components/ui";
import { expensePayoutMethodLabel } from "@/lib/expenses/payout-labels";
import {
  EXPENSE_PAYOUT_METHODS,
  type ExpensePayoutMethod,
} from "@/lib/expenses/types";
import type { ExpenseAdvance } from "@/lib/expenses/advances/types";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { ExpenseAdvanceStatusChip } from "./ExpenseAdvanceStatusChip";
import { formatExpenseDateFr } from "./expense-claim-list-helpers";

type Props = {
  advance: ExpenseAdvance | null;
  busy: boolean;
  error: string | null;
  rejectReason: string;
  paidAt: string;
  payMethod: ExpensePayoutMethod;
  payRef: string;
  onRejectReasonChange: (value: string) => void;
  onPaidAtChange: (value: string) => void;
  onPayMethodChange: (value: ExpensePayoutMethod) => void;
  onPayRefChange: (value: string) => void;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
  onMarkPaid: () => void;
  onMarkDue: () => void;
  onMarkRepaid: () => void;
  onReopen: () => void;
};

export function ExpenseAdvanceManageDialog({
  advance,
  busy,
  error,
  rejectReason,
  paidAt,
  payMethod,
  payRef,
  onRejectReasonChange,
  onPaidAtChange,
  onPayMethodChange,
  onPayRefChange,
  onClose,
  onApprove,
  onReject,
  onMarkPaid,
  onMarkDue,
  onMarkRepaid,
  onReopen,
}: Props) {
  const showPayout =
    advance?.status === "approved" || advance?.status === "due";

  return (
    <ResponsiveDialog
      open={Boolean(advance)}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>
        {advance
          ? `Avance — ${advance.beneficiaryDisplayName}`
          : "Avance sur frais"}
      </DialogTitle>
      <DialogContent>
        {advance ? (
          <Stack spacing={1.5} sx={{ pt: 0.5 }}>
            {error ? <Alert severity="error">{error}</Alert> : null}
            <ExpenseAdvanceStatusChip status={advance.status} />
            <Typography sx={{ fontWeight: 700 }}>{advance.purpose}</Typography>
            <Typography variant="body2" color="text.secondary">
              {formatCentsAsEuros(advance.amountCents)}
              {advance.status === "paid" || advance.status === "due"
                ? ` · solde ${formatCentsAsEuros(advance.remainingCents)}`
                : ""}
              {advance.beneficiaryEmail ? ` · ${advance.beneficiaryEmail}` : ""}
            </Typography>
            {advance.rejectionReason ? (
              <Alert severity="warning">Motif : {advance.rejectionReason}</Alert>
            ) : null}
            {advance.status === "approved" ? (
              <Alert severity="info">
                Avance validée. Enregistrez le versement une fois l’argent
                envoyé.
              </Alert>
            ) : null}
            {advance.payout ? (
              <Alert severity="success">
                Versée le {formatExpenseDateFr(advance.payout.paidAt)} ·{" "}
                {expensePayoutMethodLabel(advance.payout.method)}
              </Alert>
            ) : null}
            {advance.status === "requested" ? (
              <TextField
                label="Motif de refus"
                value={rejectReason}
                onChange={(e) => onRejectReasonChange(e.target.value)}
                multiline
                minRows={2}
                helperText="Indiquez le motif pour pouvoir refuser la demande."
              />
            ) : null}
            {showPayout ? (
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <TextField
                  label={
                    advance.status === "due"
                      ? "Date d’encaissement"
                      : "Date de versement"
                  }
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  value={paidAt}
                  onChange={(e) => onPaidAtChange(e.target.value)}
                  required
                />
                <FormControl fullWidth>
                  <InputLabel id="advance-pay-method">Mode</InputLabel>
                  <Select
                    labelId="advance-pay-method"
                    label="Mode"
                    value={payMethod}
                    onChange={(e) =>
                      onPayMethodChange(e.target.value as ExpensePayoutMethod)
                    }
                  >
                    {EXPENSE_PAYOUT_METHODS.map((method) => (
                      <MenuItem key={method} value={method}>
                        {expensePayoutMethodLabel(method)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Référence"
                  value={payRef}
                  onChange={(e) => onPayRefChange(e.target.value)}
                />
              </Stack>
            ) : null}
          </Stack>
        ) : null}
      </DialogContent>
      <DialogActions
        sx={{
          flexWrap: "wrap",
          gap: 1,
          px: 3,
          pb: 2,
          flexDirection: { xs: "column-reverse", sm: "row" },
          "& > :not(style)": { width: { xs: "100%", sm: "auto" } },
        }}
      >
        {advance?.status === "requested" ? (
          <>
            <Button
              color="error"
              disabled={busy || rejectReason.trim().length < 3}
              onClick={onReject}
            >
              Refuser
            </Button>
            <Button variant="contained" disabled={busy} onClick={onApprove}>
              Valider
            </Button>
          </>
        ) : null}
        {advance?.status === "approved" ? (
          <Button
            variant="contained"
            disabled={busy || !paidAt}
            onClick={onMarkPaid}
          >
            Marquer versée
          </Button>
        ) : null}
        {advance?.status === "paid" && advance.remainingCents > 0 ? (
          <Button color="warning" disabled={busy} onClick={onMarkDue}>
            Demander le reliquat
          </Button>
        ) : null}
        {advance?.status === "due" ? (
          <>
            <Button disabled={busy} onClick={onReopen}>
              Laisser à nouveau disponible
            </Button>
            <Button
              variant="contained"
              disabled={busy || !paidAt}
              onClick={onMarkRepaid}
            >
              Marquer le reliquat encaissé
            </Button>
          </>
        ) : null}
        <Button onClick={onClose} disabled={busy}>
          Fermer
        </Button>
      </DialogActions>
    </ResponsiveDialog>
  );
}
