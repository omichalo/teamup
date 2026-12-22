"use client";

import { useEffect, useState } from "react";
import {
  Button,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
  Alert,
  Stack,
  Typography,
  Checkbox,
  FormControlLabel,
} from "@mui/material";
import { ResponsiveDialog } from "@/components/ui/ResponsiveDialog";
import type { ExpectedPayment } from "@/lib/club-registration/payment/types";
import {
  centsToEurosInput,
  eurosInputToCents,
} from "@/lib/club-registration/payment/payment-draft-helpers";
import {
  PAYMENT_REFERENCE_MAX_LENGTH,
  paymentReferenceFieldLabel,
} from "@/lib/club-registration/payment/payment-reference";
import { wouldCreateOverpayment } from "@/lib/club-registration/payment/overpayment";

type Props = {
  open: boolean;
  expected: ExpectedPayment | null;
  onClose: () => void;
  remainingAmountCents?: number;
  onSubmit: (input: {
    amountCents: number;
    receivedAt: string;
    note?: string;
    reference?: string;
    confirmOverpayment?: boolean;
  }) => Promise<void>;
};

export function MarkExpectedPaymentReceivedDialog({
  open,
  expected,
  remainingAmountCents,
  onClose,
  onSubmit,
}: Props) {
  const [amountEuros, setAmountEuros] = useState("");
  const [receivedAt, setReceivedAt] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [confirmOverpayment, setConfirmOverpayment] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const expectedEuros = expected
    ? centsToEurosInput(expected.expectedAmountCents)
    : "";
  const expectedCents = expected?.expectedAmountCents ?? 0;
  const receivedCentsPreview = eurosInputToCents(amountEuros);
  const diffCentsPreview = receivedCentsPreview - expectedCents;
  const hasMismatchPreview =
    expected && receivedCentsPreview > 0 && diffCentsPreview !== 0;
  const showReferenceField =
    expected?.method === "cheque" || expected?.method === "holiday_vouchers";

  useEffect(() => {
    if (!open || !expected) {
      return;
    }
    setAmountEuros(centsToEurosInput(expected.expectedAmountCents));
    setReceivedAt(new Date().toISOString().slice(0, 10));
    setReference("");
    setNote("");
    setConfirmOverpayment(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset on open / expected.id only
  }, [open, expected?.id]);

  const amountCents = eurosInputToCents(amountEuros);
  const isOverpayment =
    remainingAmountCents != null &&
    amountCents > 0 &&
    wouldCreateOverpayment(remainingAmountCents, amountCents);

  const handleSubmit = async () => {
    if (!expected) return;
    if (amountCents <= 0) return;
    if (isOverpayment && !confirmOverpayment) return;
    setSubmitting(true);
    try {
      await onSubmit({
        amountCents,
        receivedAt: new Date(receivedAt).toISOString(),
        ...(reference.trim() ? { reference: reference.trim() } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
        ...(isOverpayment ? { confirmOverpayment: true } : {}),
      });
      onClose();
    } catch {
      // L'erreur est gérée par le parent ; la popin reste ouverte.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={submitting ? undefined : onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>Marquer comme reçu — {expected?.label ?? ""}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 1 }}>
          Confirmez le montant et la date réels de réception pour cette ligne du plan de
          paiement.
        </DialogContentText>
        {expected ? (
          <Stack spacing={1} sx={{ mb: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Montant attendu : <strong>{expectedEuros}</strong> €
            </Typography>
            {hasMismatchPreview ? (
              <Alert severity="warning">
                Montant reçu différent (reçu :{" "}
                <strong>{centsToEurosInput(receivedCentsPreview)}</strong> € · attendu :{" "}
                <strong>{expectedEuros}</strong> €). Le solde sera recalculé.
              </Alert>
            ) : null}
          </Stack>
        ) : null}
        <TextField
          label="Montant reçu (€)"
          value={amountEuros}
          onChange={(e) => setAmountEuros(e.target.value)}
          fullWidth
          sx={{ mt: 1, mb: 2 }}
        />
        <TextField
          label="Date de réception"
          type="date"
          value={receivedAt}
          onChange={(e) => setReceivedAt(e.target.value)}
          fullWidth
          InputLabelProps={{ shrink: true }}
          sx={{ mb: 2 }}
        />
        {showReferenceField ? (
          <TextField
            label={paymentReferenceFieldLabel(expected?.method)}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            fullWidth
            sx={{ mb: 2 }}
            inputProps={{ maxLength: PAYMENT_REFERENCE_MAX_LENGTH }}
            helperText="Facultatif — utile pour le suivi comptable."
          />
        ) : null}
        <TextField
          label="Note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          fullWidth
          multiline
          minRows={2}
        />
        {isOverpayment ? (
          <FormControlLabel
            sx={{ mt: 1 }}
            control={
              <Checkbox
                checked={confirmOverpayment}
                onChange={(e) => setConfirmOverpayment(e.target.checked)}
              />
            }
            label="Je confirme le trop-perçu par rapport au reste dû."
          />
        ) : null}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={submitting}>
          Annuler
        </Button>
        <Button
          variant="contained"
          onClick={() => void handleSubmit()}
          disabled={submitting || (isOverpayment && !confirmOverpayment)}
        >
          Confirmer
        </Button>
      </DialogActions>
    </ResponsiveDialog>
  );
}
