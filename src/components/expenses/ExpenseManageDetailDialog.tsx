"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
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
import { expenseCategoryLabel } from "@/lib/expenses/categories";
import { expensePayoutMethodLabel } from "@/lib/expenses/payout-labels";
import {
  EXPENSE_PAYOUT_METHODS,
  expenseClaimNetPayableCents,
  type ExpenseClaim,
  type ExpensePayoutMethod,
} from "@/lib/expenses/types";
import type { ExpenseAdvanceRemainderAction } from "@/lib/expenses/advances/types";
import { amountTtcCentsInWords } from "@/lib/expenses/amounts";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { isExpenseClaimResubmitted } from "@/lib/expenses/claim-presentation";
import { formatExpenseDateFr } from "./expense-claim-list-helpers";
import { ExpenseAttachmentPreview } from "./ExpenseAttachmentPreview";
import { ExpenseClaimTimeline } from "./ExpenseClaimTimeline";
import { ExpenseManageAdvanceRecap } from "./ExpenseManageAdvanceRecap";
import { ExpensePdfActions } from "./ExpensePdfActions";
import { ExpenseStatusChip } from "./ExpenseStatusChip";
import type { ExpenseAdvancePreview } from "./expense-advance-api";

type Props = {
  claim: ExpenseClaim | null;
  busy: boolean;
  error: string | null;
  selfManaged: boolean;
  rejectReason: string;
  paidAt: string;
  payMethod: ExpensePayoutMethod;
  payRef: string;
  remainderAction: ExpenseAdvanceRemainderAction | "";
  onRejectReasonChange: (value: string) => void;
  onPaidAtChange: (value: string) => void;
  onPayMethodChange: (value: ExpensePayoutMethod) => void;
  onPayRefChange: (value: string) => void;
  onRemainderActionChange: (value: ExpenseAdvanceRemainderAction) => void;
  onAdvancePreviewChange: (preview: ExpenseAdvancePreview | null) => void;
  remainderRequired: boolean;
  onClose: () => void;
  onReject: () => void;
  onApprove: () => void;
  onMarkReimbursed: () => void;
};

export function ExpenseManageDetailDialog({
  claim,
  busy,
  error,
  selfManaged,
  rejectReason,
  paidAt,
  payMethod,
  payRef,
  remainderAction,
  onRejectReasonChange,
  onPaidAtChange,
  onPayMethodChange,
  onPayRefChange,
  onRemainderActionChange,
  onAdvancePreviewChange,
  remainderRequired,
  onClose,
  onReject,
  onApprove,
  onMarkReimbursed,
}: Props) {
  const netPayable = claim ? expenseClaimNetPayableCents(claim) : 0;
  return (
    <Dialog
      open={Boolean(claim)}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      scroll="paper"
    >
      <DialogTitle>
        {claim
          ? `Note — ${claim.submitterDisplayName}`
          : "Note de frais"}
      </DialogTitle>
      <DialogContent dividers>
        {claim ? (
          <Stack spacing={1.5}>
            {error ? <Alert severity="error">{error}</Alert> : null}
            {selfManaged &&
            (claim.status === "submitted" || claim.status === "approved") ? (
              <Alert severity="info">
                Vous traitez votre propre note. Confirmez bien chaque étape.
              </Alert>
            ) : null}
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              flexWrap="wrap"
              useFlexGap
            >
              <ExpenseStatusChip
                status={claim.status}
                resubmitted={isExpenseClaimResubmitted(claim)}
              />
              <Typography variant="body2" color="text.secondary">
                <strong>{claim.submitterDisplayName}</strong>
                {claim.submitterEmail ? ` · ${claim.submitterEmail}` : ""}
              </Typography>
            </Stack>
            <Typography
              variant="h6"
              component="p"
              sx={{ fontWeight: 700, m: 0, lineHeight: 1.3 }}
            >
              {claim.mission}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {claim.location} · {formatCentsAsEuros(claim.totalTtcCents)} TTC ·{" "}
              {expensePayoutMethodLabel(claim.payoutMethodPreferred)}
              {claim.payoutNote ? ` — ${claim.payoutNote}` : ""}
            </Typography>
            {claim.rejectionReason ? (
              <Alert severity="warning">Motif : {claim.rejectionReason}</Alert>
            ) : null}
            {claim.status === "submitted" ||
            claim.status === "approved" ||
            claim.status === "reimbursed" ? (
              <ExpenseManageAdvanceRecap
                claim={claim}
                remainderAction={remainderAction}
                onRemainderActionChange={onRemainderActionChange}
                onPreviewChange={onAdvancePreviewChange}
              />
            ) : null}
            {claim.lines.map((line) => (
              <Stack key={line.id} spacing={0.5}>
                <Typography variant="body2">
                  {formatExpenseDateFr(line.spentOn)} ·{" "}
                  {expenseCategoryLabel(line.category)} · {line.label} ·{" "}
                  {formatCentsAsEuros(line.amountTtcCents)} TTC
                </Typography>
                <ExpenseAttachmentPreview
                  claimId={claim.id}
                  attachments={line.attachmentIds
                    .map((attId) =>
                      claim.attachments.find((a) => a.id === attId)
                    )
                    .filter(
                      (att): att is NonNullable<typeof att> => Boolean(att)
                    )}
                />
              </Stack>
            ))}
            {claim.status === "submitted" ? (
              <TextField
                label="Motif de refus"
                value={rejectReason}
                onChange={(e) => onRejectReasonChange(e.target.value)}
                multiline
                minRows={2}
                helperText="Indiquez le motif pour pouvoir refuser la note."
              />
            ) : null}
            {claim.status === "approved" && netPayable === 0 ? (
              <Alert severity="info">
                Aucun virement : la note est soldée par l’avance. Enregistrez la
                clôture.
              </Alert>
            ) : null}
            {claim.status === "approved" ? (
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <TextField
                  label="Date de paiement"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  value={paidAt}
                  onChange={(e) => onPaidAtChange(e.target.value)}
                  required
                />
                <FormControl fullWidth>
                  <InputLabel id="pay-method">Mode</InputLabel>
                  <Select
                    labelId="pay-method"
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
            {claim.reimbursement ? (
              <Alert severity="success">
                {[
                  `Remboursée le ${formatExpenseDateFr(claim.reimbursement.paidAt)}`,
                  amountTtcCentsInWords(claim.reimbursement.amountTtcCents),
                  expensePayoutMethodLabel(claim.reimbursement.method),
                  claim.reimbursement.reference?.trim()
                    ? `réf. ${claim.reimbursement.reference.trim()}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" — ")}
              </Alert>
            ) : null}
            <ExpenseClaimTimeline claim={claim} />
          </Stack>
        ) : null}
      </DialogContent>
      <DialogActions sx={{ flexWrap: "wrap", gap: 1 }}>
        {claim && claim.status !== "draft" ? (
          <ExpensePdfActions claimId={claim.id} />
        ) : null}
        {claim?.status === "submitted" ? (
          <>
            <Button
              color="error"
              disabled={busy || rejectReason.trim().length < 3}
              onClick={onReject}
            >
              Refuser
            </Button>
            <Button
              variant="contained"
              disabled={busy || remainderRequired}
              onClick={onApprove}
            >
              Valider
            </Button>
          </>
        ) : null}
        {claim?.status === "approved" ? (
          <Button
            variant="contained"
            disabled={busy || !paidAt}
            onClick={onMarkReimbursed}
          >
            {netPayable === 0 ? "Clôturer la note" : "Marquer remboursé"}
          </Button>
        ) : null}
        <Button onClick={onClose} disabled={busy}>
          Fermer
        </Button>
      </DialogActions>
    </Dialog>
  );
}
