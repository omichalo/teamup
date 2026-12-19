"use client";

import { useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import {
  EXPENSE_ATTESTATION_TEXT,
  EXPENSE_ATTACHMENT_MAX_PER_LINE,
} from "@/lib/expenses/constants";
import type { ExpenseClaim } from "@/lib/expenses/types";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { ExpenseClaimAdvancePreview } from "./ExpenseClaimAdvancePreview";
import { ExpenseClaimFormFooter } from "./ExpenseClaimFormFooter";
import { ExpenseClaimFormSection } from "./ExpenseClaimFormSection";
import { ExpenseClaimInfoFields } from "./ExpenseClaimInfoFields";
import { ExpenseClaimStatusAlerts } from "./ExpenseClaimStatusAlerts";
import { ExpenseClaimTimeline } from "./ExpenseClaimTimeline";
import { ExpenseLineFields } from "./ExpenseLineFields";
import { ExpensePdfActions } from "./ExpensePdfActions";
import {
  createExpenseClaim,
  deleteExpenseAttachment,
  deleteExpenseClaimDraft,
  submitExpenseClaim,
  updateExpenseClaim,
  uploadExpenseAttachment,
} from "./expense-api";
import {
  emptyExpenseLine,
  formFromClaim,
  formToWritePayload,
  validateExpenseForm,
  type ExpenseFormState,
} from "./expense-form-types";

type Props = {
  initialClaim?: ExpenseClaim | null;
  initialDisplayName: string;
  onSaved: (claim: ExpenseClaim) => void;
  onCancel: () => void;
  onDeleted?: () => void;
  onBusyChange?: (busy: boolean) => void;
};

export function ExpenseClaimForm({
  initialClaim,
  initialDisplayName,
  onSaved,
  onCancel,
  onDeleted,
  onBusyChange,
}: Props) {
  const [form, setForm] = useState<ExpenseFormState>(() =>
    initialClaim
      ? formFromClaim(initialClaim)
      : {
          submitterDisplayName: initialDisplayName,
          mission: "",
          location: "",
          payoutMethodPreferred: "",
          payoutNote: "",
          lines: [emptyExpenseLine()],
        }
  );
  const [claim, setClaim] = useState<ExpenseClaim | null>(initialClaim ?? null);
  const [attested, setAttested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (error) {
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [error]);

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  const editable =
    !claim || claim.status === "draft" || claim.status === "rejected";

  const saveDraft = async (): Promise<ExpenseClaim> => {
    const payload = formToWritePayload(form);
    if (claim) {
      return updateExpenseClaim(claim.id, payload);
    }
    return createExpenseClaim(payload);
  };

  const handleSave = async () => {
    const validationError = validateExpenseForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const saved = await saveDraft();
      setClaim(saved);
      setForm(formFromClaim(saved));
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setBusy(false);
    }
  };

  const handleUpload = async (lineId: string, file: File | null) => {
    if (!file) {
      return;
    }
    const targetLine = form.lines.find((line) => line.id === lineId);
    if (
      targetLine &&
      targetLine.attachmentIds.length >= EXPENSE_ATTACHMENT_MAX_PER_LINE
    ) {
      setError(
        `Maximum ${EXPENSE_ATTACHMENT_MAX_PER_LINE} justificatifs par ligne.`
      );
      return;
    }
    const validationError = validateExpenseForm(form);
    if (validationError) {
      setError(
        `${validationError} (nécessaire avant d'ajouter un justificatif)`
      );
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // Toujours persister avant upload : une ligne ajoutée localement
      // (ex. 2e dépense) n'existe pas encore côté serveur sinon → 400 « Ligne introuvable ».
      const current = await saveDraft();
      setClaim(current);
      setForm(formFromClaim(current));
      const updated = await uploadExpenseAttachment({
        claimId: current.id,
        file,
        lineId,
      });
      setClaim(updated);
      setForm(formFromClaim(updated));
      onSaved(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload impossible");
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveAttachment = async (attachmentId: string) => {
    if (!claim) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const updated = await deleteExpenseAttachment({
        claimId: claim.id,
        attachmentId,
      });
      setClaim(updated);
      setForm(formFromClaim(updated));
      onSaved(updated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Suppression du justificatif impossible"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async () => {
    const validationError = validateExpenseForm(form, {
      requireAttachments: true,
      requireAttestation: true,
      attested,
    });
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const saved = await saveDraft();
      const submitted = await submitExpenseClaim(saved.id);
      setClaim(submitted);
      onSaved(submitted);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Soumission impossible");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDraft = async () => {
    if (!claim || claim.status !== "draft") {
      return;
    }
    const confirmed = window.confirm(
      "Supprimer définitivement ce brouillon et ses justificatifs ?"
    );
    if (!confirmed) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await deleteExpenseClaimDraft(claim.id);
      onDeleted?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suppression impossible");
    } finally {
      setBusy(false);
    }
  };

  const previewTtc = form.lines.reduce((sum, line) => {
    const ttc = Number.parseFloat(line.amountTtcEuros.replace(",", ".")) || 0;
    return sum + Math.round(ttc * 100);
  }, 0);

  const totalCents =
    claim && !editable ? claim.totalTtcCents : previewTtc;

  return (
    <Stack spacing={2.5}>
      {error ? (
        <Alert ref={errorRef} severity="error">
          {error}
        </Alert>
      ) : null}
      <ExpenseClaimStatusAlerts claim={claim} />
      {claim && claim.status !== "draft" ? (
        <ExpensePdfActions claimId={claim.id} compact />
      ) : null}
      {claim ? <ExpenseClaimTimeline claim={claim} /> : null}

      <ExpenseClaimFormSection
        title="Informations"
        description="Identité et contexte de la dépense pour le club."
      >
        <ExpenseClaimInfoFields
          form={form}
          editable={editable}
          busy={busy}
          onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
        />
      </ExpenseClaimFormSection>

      <ExpenseClaimFormSection
        title="Dépenses"
        description="Une ligne = une dépense avec son justificatif (photo prise sur place ou fichier)."
      >
        {form.lines.map((line, index) => (
          <ExpenseLineFields
            key={line.id}
            index={index}
            line={line}
            claim={claim}
            editable={editable}
            busy={busy}
            canRemove={form.lines.length > 1}
            onChange={(patch) =>
              setForm((prev) => ({
                ...prev,
                lines: prev.lines.map((l) =>
                  l.id === line.id ? { ...l, ...patch } : l
                ),
              }))
            }
            onRemove={() =>
              setForm((prev) => ({
                ...prev,
                lines: prev.lines.filter((l) => l.id !== line.id),
              }))
            }
            onUpload={(file) => void handleUpload(line.id, file)}
            onRemoveAttachment={(attachmentId) =>
              void handleRemoveAttachment(attachmentId)
            }
          />
        ))}
        {editable ? (
          <Box>
            <Button
              disabled={busy}
              startIcon={<AddIcon />}
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  lines: [...prev.lines, emptyExpenseLine()],
                }))
              }
            >
              Ajouter une ligne
            </Button>
          </Box>
        ) : null}
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="baseline"
          sx={{
            pt: 0.5,
            borderTop: 1,
            borderColor: "divider",
          }}
        >
          <Typography variant="body2" color="text.secondary">
            {editable ? "Total estimé" : "Total"}
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {formatCentsAsEuros(totalCents)}
          </Typography>
        </Stack>
        <ExpenseClaimAdvancePreview totalTtcCents={totalCents} claim={claim} />
      </ExpenseClaimFormSection>

      {editable ? (
        <ExpenseClaimFormSection
          title="Avant de soumettre"
          description="Conservez les originaux. Les frais de pratique sportive des joueurs ne relèvent pas du bénévolat fiscal."
        >
          <FormControlLabel
            control={
              <Checkbox
                checked={attested}
                onChange={(e) => setAttested(e.target.checked)}
                disabled={busy}
                required
              />
            }
            label={EXPENSE_ATTESTATION_TEXT}
          />
          <FormHelperText sx={{ ml: 4.5, mt: -1 }}>
            Obligatoire pour soumettre la note
          </FormHelperText>
        </ExpenseClaimFormSection>
      ) : null}

      <ExpenseClaimFormFooter
        editable={editable}
        busy={busy}
        canDeleteDraft={claim?.status === "draft"}
        onCancel={onCancel}
        onSave={() => void handleSave()}
        onSubmit={() => void handleSubmit()}
        onDeleteDraft={() => void handleDeleteDraft()}
      />
    </Stack>
  );
}
