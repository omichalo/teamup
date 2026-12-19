"use client";

import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { ResponsiveDialog } from "@/components/ui";
import {
  createManagedExpenseAdvance,
  parseEuroInputToCents,
  searchExpenseBeneficiaries,
  type ExpenseBeneficiaryHit,
} from "./expense-advance-api";

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
};

export function ExpenseAdvanceCreateDialog({ open, onClose, onCreated }: Props) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<ExpenseBeneficiaryHit[]>([]);
  const [beneficiary, setBeneficiary] = useState<ExpenseBeneficiaryHit | null>(
    null
  );
  const [displayName, setDisplayName] = useState("");
  const [amount, setAmount] = useState("");
  const [purpose, setPurpose] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    setQuery("");
    setHits([]);
    setBeneficiary(null);
    setDisplayName("");
    setAmount("");
    setPurpose("");
    setError(null);
  }, [open]);

  useEffect(() => {
    if (!open || query.trim().length < 1) {
      setHits([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void searchExpenseBeneficiaries(query.trim())
        .then(setHits)
        .catch(() => setHits([]));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [open, query]);

  const submit = async () => {
    const amountCents = parseEuroInputToCents(amount);
    if (!beneficiary) {
      setError("Choisissez un membre avec un compte TeamUp.");
      return;
    }
    if (displayName.trim().length < 2) {
      setError("Indiquez le nom du bénéficiaire.");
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
      await createManagedExpenseAdvance({
        amountCents,
        purpose: purpose.trim(),
        beneficiaryDisplayName: displayName.trim(),
        beneficiaryUid: beneficiary.uid,
      });
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Création impossible");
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
      <DialogTitle>Créer une avance</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 0.5 }}>
          {error ? <Alert severity="error">{error}</Alert> : null}
          <Alert severity="info">
            L’avance sera créée comme validée. Enregistrez ensuite le versement
            quand l’argent aura été envoyé.
          </Alert>
          <Autocomplete
            options={hits}
            value={beneficiary}
            onChange={(_e, value) => {
              setBeneficiary(value);
              if (value) {
                setDisplayName(value.displayName);
              }
            }}
            inputValue={query}
            onInputChange={(_e, value) => setQuery(value)}
            getOptionLabel={(option) =>
              option.email
                ? `${option.displayName} · ${option.email}`
                : option.displayName
            }
            isOptionEqualToValue={(a, b) => a.uid === b.uid}
            renderInput={(params) => {
              const { size, InputLabelProps, ...restParams } = params;
              void size;
              void InputLabelProps;
              return (
                <TextField
                  {...restParams}
                  label="Bénéficiaire (compte TeamUp)"
                />
              );
            }}
          />
          <TextField
            label="Nom affiché"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            disabled={busy}
          />
          <TextField
            label="Montant (€)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={busy}
            inputMode="decimal"
          />
          <TextField
            label="Motif"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            disabled={busy}
            multiline
            minRows={2}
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
          Créer l’avance
        </Button>
      </DialogActions>
    </ResponsiveDialog>
  );
}
