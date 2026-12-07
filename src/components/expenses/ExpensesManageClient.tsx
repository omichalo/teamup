"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useSearchParams } from "next/navigation";
import { isSelfManagedExpense } from "@/lib/expenses/access";
import {
  isExpenseClaimResubmitted,
  summarizeExpenseActionQueue,
} from "@/lib/expenses/claim-presentation";
import {
  type ExpenseClaim,
  type ExpensePayoutMethod,
} from "@/lib/expenses/types";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { useAuth } from "@/hooks/useAuth";
import { PageHeader } from "@/components/ui/PageHeader";
import { ExpenseStatusChip } from "./ExpenseStatusChip";
import { ExpenseManageDetailDialog } from "./ExpenseManageDetailDialog";
import { ExpenseManageQueueSummary } from "./ExpenseManageQueueSummary";
import {
  buildExpenseManageQuery,
  ExpenseManageFilters,
  INITIAL_EXPENSE_MANAGE_FILTERS,
  type ExpenseManageFilterState,
} from "./ExpenseManageFilters";
import { formatExpenseDateFr } from "./expense-claim-list-helpers";
import {
  approveExpenseClaim,
  fetchExpenseClaim,
  fetchManagedExpenseClaims,
  markExpenseReimbursed,
  rejectExpenseClaim,
} from "./expense-api";

export function ExpensesManageClient() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const [claims, setClaims] = useState<ExpenseClaim[]>([]);
  const [selected, setSelected] = useState<ExpenseClaim | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [paidAt, setPaidAt] = useState(new Date().toISOString().slice(0, 10));
  const [payMethod, setPayMethod] = useState<ExpensePayoutMethod>("transfer");
  const [payRef, setPayRef] = useState("");
  const [filters, setFilters] = useState<ExpenseManageFilterState>(
    INITIAL_EXPENSE_MANAGE_FILTERS
  );
  const [debouncedQ, setDebouncedQ] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQ(filters.q.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [filters.q]);

  const queryFilters = useMemo(
    () => ({ ...filters, q: debouncedQ }),
    [filters, debouncedQ]
  );
  const query = useMemo(
    () => buildExpenseManageQuery(queryFilters),
    [queryFilters]
  );

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setClaims(await fetchManagedExpenseClaims(query));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chargement impossible");
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const resetActionFields = () => {
    setRejectReason("");
    setPaidAt(new Date().toISOString().slice(0, 10));
    setPayMethod("transfer");
    setPayRef("");
    setDialogError(null);
  };

  const openClaim = (claim: ExpenseClaim) => {
    resetActionFields();
    setPayMethod(claim.payoutMethodPreferred);
    setSelected(claim);
    void fetchExpenseClaim(claim.id)
      .then((fresh) => {
        setPayMethod(fresh.payoutMethodPreferred);
        setSelected(fresh);
      })
      .catch(() => undefined);
  };

  const closeClaim = () => {
    if (busy) {
      return;
    }
    setSelected(null);
    setDialogError(null);
  };

  useEffect(() => {
    const id = searchParams.get("id");
    if (!id) {
      return;
    }
    void fetchExpenseClaim(id)
      .then((claim) => {
        openClaim(claim);
      })
      .catch(() => undefined);
    // Deep-link: reload detail when `id` query changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional on searchParams only
  }, [searchParams]);

  const confirmIfSelfManaged = (actionLabel: string): boolean => {
    if (
      !user?.id ||
      !selected ||
      !isSelfManagedExpense({
        uid: user.id,
        createdByUid: selected.createdByUid,
      })
    ) {
      return true;
    }
    return window.confirm(
      `Vous allez ${actionLabel} votre propre note de frais. Continuer ?`
    );
  };

  const runAction = async (action: () => Promise<ExpenseClaim>) => {
    setBusy(true);
    setDialogError(null);
    try {
      const updated = await action();
      setPayMethod(updated.payoutMethodPreferred);
      setRejectReason("");
      setSelected(updated);
      await reload();
    } catch (err) {
      setDialogError(err instanceof Error ? err.message : "Action impossible");
    } finally {
      setBusy(false);
    }
  };

  const selfManaged = Boolean(
    user?.id &&
      selected &&
      isSelfManagedExpense({
        uid: user.id,
        createdByUid: selected.createdByUid,
      })
  );

  const queueSummary = useMemo(
    () => summarizeExpenseActionQueue(claims),
    [claims]
  );

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2.5, sm: 3.5 } }}>
      <Stack spacing={3}>
        <PageHeader
          title="Notes de frais — gestion"
          subtitle="Validez les demandes, puis marquez les remboursements effectués."
          marginBottom={0}
        />

        {error ? <Alert severity="error">{error}</Alert> : null}

        <ExpenseManageFilters
          value={filters}
          onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
        />

        {!loading && claims.length > 0 ? (
          <ExpenseManageQueueSummary summary={queueSummary} />
        ) : null}

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
            <CircularProgress aria-label="Chargement des notes" />
          </Box>
        ) : claims.length === 0 ? (
          <Alert severity="info">
            {filters.statusFilter ===
            INITIAL_EXPENSE_MANAGE_FILTERS.statusFilter
              ? "Aucune note en attente d’action pour le moment."
              : "Aucune note ne correspond à ces filtres."}
          </Alert>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table size="small" aria-label="Notes de frais à traiter">
              <TableHead>
                <TableRow>
                  <TableCell>Demandeur</TableCell>
                  <TableCell>Mission</TableCell>
                  <TableCell>Statut</TableCell>
                  <TableCell align="right">TTC</TableCell>
                  <TableCell>Soumise</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {claims.map((claim) => (
                  <TableRow key={claim.id} hover>
                    <TableCell>{claim.submitterDisplayName}</TableCell>
                    <TableCell>
                      <Typography variant="body2" noWrap sx={{ maxWidth: 280 }}>
                        {claim.mission}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <ExpenseStatusChip
                        status={claim.status}
                        resubmitted={isExpenseClaimResubmitted(claim)}
                      />
                    </TableCell>
                    <TableCell align="right">
                      {formatCentsAsEuros(claim.totalTtcCents)}
                    </TableCell>
                    <TableCell>
                      {formatExpenseDateFr(
                        claim.submittedAt ?? claim.createdAt
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <Button size="small" onClick={() => openClaim(claim)}>
                        Détail
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Stack>

      <ExpenseManageDetailDialog
        claim={selected}
        busy={busy}
        error={dialogError}
        selfManaged={selfManaged}
        rejectReason={rejectReason}
        paidAt={paidAt}
        payMethod={payMethod}
        payRef={payRef}
        onRejectReasonChange={setRejectReason}
        onPaidAtChange={setPaidAt}
        onPayMethodChange={setPayMethod}
        onPayRefChange={setPayRef}
        onClose={closeClaim}
        onReject={() => {
          if (!selected || !confirmIfSelfManaged("refuser")) {
            return;
          }
          void runAction(() =>
            rejectExpenseClaim(selected.id, rejectReason.trim())
          );
        }}
        onApprove={() => {
          if (!selected || !confirmIfSelfManaged("valider")) {
            return;
          }
          void runAction(() => approveExpenseClaim(selected.id));
        }}
        onMarkReimbursed={() => {
          if (!selected || !confirmIfSelfManaged("marquer comme remboursée")) {
            return;
          }
          void runAction(() =>
            markExpenseReimbursed(selected.id, {
              method: payMethod,
              paidAt,
              reference: payRef.trim() || null,
            })
          );
        }}
      />
    </Container>
  );
}
