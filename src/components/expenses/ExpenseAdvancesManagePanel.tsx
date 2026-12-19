"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import type { ExpenseAdvance } from "@/lib/expenses/advances/types";
import type { ExpensePayoutMethod } from "@/lib/expenses/types";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { ExpenseAdvanceCreateDialog } from "./ExpenseAdvanceCreateDialog";
import { ExpenseAdvanceManageDialog } from "./ExpenseAdvanceManageDialog";
import { ExpenseAdvanceStatusChip } from "./ExpenseAdvanceStatusChip";
import {
  approveExpenseAdvance,
  fetchManagedExpenseAdvances,
  markExpenseAdvanceDue,
  markExpenseAdvancePaid,
  markExpenseAdvanceRepaid,
  rejectExpenseAdvance,
  reopenExpenseAdvance,
} from "./expense-advance-api";

type Props = {
  initialAdvanceId?: string | null;
};

const ACTION_STATUSES = new Set(["requested", "approved", "paid", "due"]);

export function ExpenseAdvancesManagePanel({ initialAdvanceId }: Props) {
  const [advances, setAdvances] = useState<ExpenseAdvance[]>([]);
  const [selected, setSelected] = useState<ExpenseAdvance | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [paidAt, setPaidAt] = useState(new Date().toISOString().slice(0, 10));
  const [payMethod, setPayMethod] = useState<ExpensePayoutMethod>("transfer");
  const [payRef, setPayRef] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setAdvances(await fetchManagedExpenseAdvances());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chargement impossible");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const resetFields = () => {
    setRejectReason("");
    setPaidAt(new Date().toISOString().slice(0, 10));
    setPayMethod("transfer");
    setPayRef("");
    setDialogError(null);
  };

  const openAdvance = (advance: ExpenseAdvance) => {
    resetFields();
    setSelected(advance);
  };

  useEffect(() => {
    if (!initialAdvanceId || advances.length === 0) {
      return;
    }
    const found = advances.find((advance) => advance.id === initialAdvanceId);
    if (found) {
      openAdvance(found);
    }
    // Deep-link from the request email.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open once list is loaded
  }, [initialAdvanceId, advances]);

  const runAction = async (action: () => Promise<ExpenseAdvance>) => {
    setBusy(true);
    setDialogError(null);
    try {
      const updated = await action();
      setSelected(updated);
      await reload();
    } catch (err) {
      setDialogError(err instanceof Error ? err.message : "Action impossible");
    } finally {
      setBusy(false);
    }
  };

  const queue = useMemo(
    () =>
      advances.filter(
        (advance) =>
          ACTION_STATUSES.has(advance.status) &&
          (advance.status !== "paid" || advance.remainingCents > 0)
      ),
    [advances]
  );

  return (
    <Stack spacing={2}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
      >
        <Typography variant="body2" color="text.secondary">
          Validez les demandes, enregistrez les versements, puis suivez les
          reliquats à rendre.
        </Typography>
        <Button
          variant="contained"
          onClick={() => setCreateOpen(true)}
          sx={{ width: { xs: "100%", sm: "auto" } }}
        >
          Créer une avance
        </Button>
      </Stack>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
          <CircularProgress aria-label="Chargement des avances" />
        </Box>
      ) : queue.length === 0 ? (
        <Alert severity="info">Aucune avance en attente d’action.</Alert>
      ) : (
        <TableContainer sx={{ overflowX: "auto" }}>
          <Table size="small" aria-label="Avances sur frais à traiter">
            <TableHead>
              <TableRow>
                <TableCell>Bénéficiaire</TableCell>
                <TableCell>Motif</TableCell>
                <TableCell>Statut</TableCell>
                <TableCell align="right">Montant</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {queue.map((advance) => (
                <TableRow key={advance.id} hover>
                  <TableCell>{advance.beneficiaryDisplayName}</TableCell>
                  <TableCell>
                    <Typography variant="body2" noWrap sx={{ maxWidth: 240 }}>
                      {advance.purpose}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <ExpenseAdvanceStatusChip status={advance.status} />
                  </TableCell>
                  <TableCell align="right">
                    {formatCentsAsEuros(
                      advance.status === "paid" || advance.status === "due"
                        ? advance.remainingCents
                        : advance.amountCents
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Button size="small" onClick={() => openAdvance(advance)}>
                      Traiter
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <ExpenseAdvanceCreateDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => void reload()}
      />
      <ExpenseAdvanceManageDialog
        advance={selected}
        busy={busy}
        error={dialogError}
        rejectReason={rejectReason}
        paidAt={paidAt}
        payMethod={payMethod}
        payRef={payRef}
        onRejectReasonChange={setRejectReason}
        onPaidAtChange={setPaidAt}
        onPayMethodChange={setPayMethod}
        onPayRefChange={setPayRef}
        onClose={() => {
          if (!busy) {
            setSelected(null);
            setDialogError(null);
          }
        }}
        onApprove={() => {
          if (!selected) return;
          void runAction(() => approveExpenseAdvance(selected.id));
        }}
        onReject={() => {
          if (!selected) return;
          void runAction(() =>
            rejectExpenseAdvance(selected.id, rejectReason.trim())
          );
        }}
        onMarkPaid={() => {
          if (!selected) return;
          void runAction(() =>
            markExpenseAdvancePaid(selected.id, {
              method: payMethod,
              paidAt,
              reference: payRef.trim() || null,
            })
          );
        }}
        onMarkDue={() => {
          if (!selected) return;
          void runAction(() => markExpenseAdvanceDue(selected.id));
        }}
        onMarkRepaid={() => {
          if (!selected) return;
          void runAction(() =>
            markExpenseAdvanceRepaid(selected.id, {
              method: payMethod,
              paidAt,
              reference: payRef.trim() || null,
            })
          );
        }}
        onReopen={() => {
          if (!selected) return;
          void runAction(() => reopenExpenseAdvance(selected.id));
        }}
      />
    </Stack>
  );
}
