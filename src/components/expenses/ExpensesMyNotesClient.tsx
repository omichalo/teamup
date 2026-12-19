"use client";

import { useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import { useSearchParams } from "next/navigation";
import { isUsableCivilName } from "@/lib/expenses/civil-name";
import type { ExpenseClaim } from "@/lib/expenses/types";
import { useAuth } from "@/hooks/useAuth";
import { PageHeader } from "@/components/ui/PageHeader";
import { ExpenseAdvancesMemberPanel } from "./ExpenseAdvancesMemberPanel";
import { ExpenseClaimForm } from "./ExpenseClaimForm";
import { EXPENSE_CLAIM_DIALOG_ACTIONS_ID } from "./ExpenseClaimFormFooter";
import { ExpenseClaimListItem } from "./ExpenseClaimListItem";
import { ExpenseStatusChip } from "./ExpenseStatusChip";
import { sortMyExpenseClaims } from "./expense-claim-list-helpers";
import { fetchExpenseClaim, fetchMyExpenseClaims } from "./expense-api";

export function ExpensesMyNotesClient() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const [claims, setClaims] = useState<ExpenseClaim[]>([]);
  const [selected, setSelected] = useState<ExpenseClaim | null>(null);
  const [creating, setCreating] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [formBusy, setFormBusy] = useState(false);

  const initialDisplayName =
    user?.displayName && isUsableCivilName(user.displayName)
      ? user.displayName
      : "";

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setClaims(sortMyExpenseClaims(await fetchMyExpenseClaims()));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    const id = searchParams.get("id");
    if (!id) {
      return;
    }
    void fetchExpenseClaim(id)
      .then((claim) => {
        setSelected(claim);
        setCreating(false);
        setEditorKey((k) => k + 1);
      })
      .catch(() => undefined);
  }, [searchParams]);

  const openEditor = selected !== null || creating;

  const closeEditor = () => {
    if (formBusy) {
      return;
    }
    setCreating(false);
    setSelected(null);
    setFormBusy(false);
  };

  const openCreate = () => {
    setSelected(null);
    setCreating(true);
    setEditorKey((k) => k + 1);
  };

  const openClaim = (claim: ExpenseClaim) => {
    setCreating(false);
    // Optimistic open from list, then refresh (attachments / statut à jour).
    setSelected(claim);
    setEditorKey((k) => k + 1);
    void fetchExpenseClaim(claim.id)
      .then((fresh) => {
        setSelected(fresh);
        setEditorKey((k) => k + 1);
      })
      .catch(() => undefined);
  };

  const dialogTitle = (() => {
    if (creating && !selected) {
      return "Nouvelle note de frais";
    }
    if (selected?.status === "draft") {
      return "Continuer le brouillon";
    }
    if (selected?.status === "rejected") {
      return "Corriger la note";
    }
    return "Détail de la note";
  })();

  return (
    <Container maxWidth="md" sx={{ py: { xs: 2.5, sm: 3.5 } }}>
      <Stack spacing={3}>
        <PageHeader
          eyebrow="Mon espace"
          title="Mes notes de frais"
          subtitle="Déclarez une dépense, joignez le justificatif, puis suivez validation et remboursement."
          marginBottom={0}
          actions={
            !loading && claims.length > 0 ? (
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={openCreate}
              >
                Nouvelle note
              </Button>
            ) : undefined
          }
        />

        {error ? <Alert severity="error">{error}</Alert> : null}

        <ExpenseAdvancesMemberPanel initialDisplayName={initialDisplayName} />

        {loading ? (
          <Typography color="text.secondary">Chargement…</Typography>
        ) : null}

        {!loading && claims.length === 0 && !error ? (
          <Paper
            variant="outlined"
            sx={{
              px: { xs: 2.5, sm: 4 },
              py: { xs: 4.5, sm: 6 },
              textAlign: "center",
              borderRadius: 3,
            }}
          >
            <Stack spacing={2} alignItems="center">
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  bgcolor: "primary.main",
                  color: "primary.contrastText",
                  opacity: 0.92,
                }}
              >
                <ReceiptLongOutlinedIcon />
              </Box>
              <Stack spacing={1} alignItems="center">
                <Typography variant="h6" component="p" sx={{ fontWeight: 700 }}>
                  Commencez votre première note
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ maxWidth: 420 }}
                >
                  Indiquez la mission, le montant payé et joignez le ticket ou
                  la facture. Ensuite, suivez la validation et le remboursement.
                </Typography>
              </Stack>
              <Button
                variant="contained"
                size="large"
                startIcon={<AddIcon />}
                onClick={openCreate}
              >
                Créer une note de frais
              </Button>
            </Stack>
          </Paper>
        ) : null}

        {claims.length > 0 ? (
          <Stack spacing={1.5}>
            {claims.map((claim) => (
              <ExpenseClaimListItem
                key={claim.id}
                claim={claim}
                onOpen={() => openClaim(claim)}
              />
            ))}
          </Stack>
        ) : null}
      </Stack>

      <Dialog
        open={openEditor}
        onClose={(_event, reason) => {
          if (formBusy && (reason === "backdropClick" || reason === "escapeKeyDown")) {
            return;
          }
          closeEditor();
        }}
        fullWidth
        maxWidth="md"
        scroll="paper"
        PaperProps={{ sx: { borderRadius: { xs: 0, sm: 3 } } }}
      >
        <DialogTitle
          sx={{
            pr: 6,
            pb: 1.5,
            fontWeight: 700,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: 1,
          }}
        >
          <Box component="span">{dialogTitle}</Box>
          {selected ? (
            <Box aria-hidden>
              <ExpenseStatusChip status={selected.status} />
            </Box>
          ) : null}
          <IconButton
            aria-label="Fermer"
            onClick={closeEditor}
            disabled={formBusy}
            sx={{ position: "absolute", right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent
          dividers
          sx={{
            px: { xs: 2, sm: 3 },
            py: 2.5,
            bgcolor: (theme) =>
              theme.palette.mode === "light" ? "grey.50" : "background.default",
          }}
        >
          <ExpenseClaimForm
            key={editorKey}
            initialClaim={selected}
            initialDisplayName={initialDisplayName}
            onCancel={closeEditor}
            onBusyChange={setFormBusy}
            onDeleted={() => {
              setCreating(false);
              setSelected(null);
              setFormBusy(false);
              void reload();
            }}
            onSaved={(claim) => {
              setSelected(claim);
              setCreating(false);
              void reload();
            }}
          />
        </DialogContent>
        <DialogActions
          id={EXPENSE_CLAIM_DIALOG_ACTIONS_ID}
          sx={{
            px: { xs: 2, sm: 3 },
            py: 1.75,
            justifyContent: "stretch",
          }}
        />
      </Dialog>
    </Container>
  );
}
