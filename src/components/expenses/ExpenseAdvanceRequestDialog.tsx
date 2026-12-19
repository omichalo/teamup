"use client";

import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { ResponsiveDialog } from "@/components/ui";
import { isUsableCivilName } from "@/lib/expenses/civil-name";
import {
  parseEuroInputToCents,
  requestExpenseAdvance,
} from "./expense-advance-api";

type Props = {
  open: boolean;
  initialDisplayName: string;
  onClose: () => void;
  onCreated: () => void;
};

export function ExpenseAdvanceRequestDialog({
  open,
  initialDisplayName,
  onClose,
  onCreated,
}: Props) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [amount, setAmount] = useState("");
  const [purpose, setPurpose] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDisplayName(initialDisplayName);
      setAmount("");
      setPurpose("");
      setError(null);
    }
  }, [initialDisplayName, open]);

  const submit = async () => {
    const amountCents = parseEuroInputToCents(amount);
    if (!isUsableCivilName(displayName)) {
      setError("Indiquez votre nom et prénom complets.");
      return;
    }
    if (amountCents == null) {
      setError("Indiquez un montant positif.");
      return;
    }
    if (purpose.trim().length < 3) {
      setError("Précisez le motif de l’avance.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await requestExpenseAdvance({
        amountCents,
        purpose: purpose.trim(),
        beneficiaryDisplayName: displayName.trim(),
      });
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demande impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={busy ? undefined : onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>Demander une avance</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 0.5 }}>
          {error ? <Alert severity="error">{error}</Alert> : null}
          <TextField
            label="Nom et prénom"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            disabled={busy}
            required
          />
          <TextField
            label="Montant (€)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={busy}
            required
            inputMode="decimal"
          />
          <TextField
            label="Motif"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            disabled={busy}
            required
            multiline
            minRows={2}
            helperText="Ex. déplacement au championnat, achat de matériel."
          />
        </Stack>
      </DialogContent>
      <DialogActions
        sx={{
          px: 3,
          pb: 2,
          flexDirection: { xs: "column-reverse", sm: "row" },
          "& > :not(style)": { width: { xs: "100%", sm: "auto" } },
        }}
      >
        <Button onClick={onClose} disabled={busy}>
          Annuler
        </Button>
        <Button variant="contained" onClick={() => void submit()} disabled={busy}>
          Envoyer la demande
        </Button>
      </DialogActions>
    </ResponsiveDialog>
  );
}
