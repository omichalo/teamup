"use client";

import { useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ExpenseAdvance } from "@/lib/expenses/advances/types";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { SectionCard } from "@/components/ui";
import { ExpenseAdvanceRequestDialog } from "./ExpenseAdvanceRequestDialog";
import { ExpenseAdvanceStatusChip } from "./ExpenseAdvanceStatusChip";
import { fetchMyExpenseAdvances } from "./expense-advance-api";

type Props = {
  initialDisplayName: string;
};

function openBalanceCents(advances: ExpenseAdvance[]): number {
  return advances
    .filter((advance) => advance.status === "paid")
    .reduce((sum, advance) => sum + advance.remainingCents, 0);
}

export function ExpenseAdvancesMemberPanel({ initialDisplayName }: Props) {
  const [advances, setAdvances] = useState<ExpenseAdvance[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [requestOpen, setRequestOpen] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setAdvances(await fetchMyExpenseAdvances());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chargement impossible");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const due = advances.filter((advance) => advance.status === "due");
  const balance = openBalanceCents(advances);
  const visible = advances;

  return (
    <SectionCard
      title="Avances sur frais"
      description="Demandez une avance avant une mission. Elle sera déduite de vos notes après validation."
      action={
        <Button
          variant="outlined"
          onClick={() => setRequestOpen(true)}
          sx={{ width: { xs: "100%", sm: "auto" } }}
        >
          Demander une avance
        </Button>
      }
    >
      <Stack spacing={1.5}>
        {error ? <Alert severity="error">{error}</Alert> : null}
        {due.map((advance) => (
          <Alert key={advance.id} severity="warning">
            Reliquat à rendre au club : {formatCentsAsEuros(advance.remainingCents)}{" "}
            ({advance.purpose}).
          </Alert>
        ))}
        {balance > 0 ? (
          <Alert severity="info">
            Solde d’avance disponible : {formatCentsAsEuros(balance)}. Il sera
            déduit à la validation de votre prochaine note.
          </Alert>
        ) : null}
        {loading ? (
          <Typography color="text.secondary">Chargement des avances…</Typography>
        ) : null}
        {!loading && visible.length === 0 && !error ? (
          <Typography variant="body2" color="text.secondary">
            Aucune avance en cours. Vous pouvez en demander une si vous devez
            avancer des frais pour le club.
          </Typography>
        ) : null}
        {visible.map((advance) => (
          <Paper
            key={advance.id}
            variant="outlined"
            sx={{
              p: 1.75,
              borderRadius: 2,
              "&:hover": { borderColor: "primary.main" },
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
            >
              <Stack spacing={0.5} sx={{ minWidth: 0 }}>
                <ExpenseAdvanceStatusChip status={advance.status} />
                <Typography sx={{ fontWeight: 600, wordBreak: "break-word" }}>
                  {advance.purpose}
                </Typography>
                {advance.status === "approved" ? (
                  <Typography variant="body2" color="text.secondary">
                    Validée, en attente de versement.
                  </Typography>
                ) : null}
                {advance.rejectionReason ? (
                  <Typography variant="body2" color="error">
                    Motif : {advance.rejectionReason}
                  </Typography>
                ) : null}
              </Stack>
              <Typography sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                {formatCentsAsEuros(
                  advance.status === "paid" || advance.status === "due"
                    ? advance.remainingCents
                    : advance.amountCents
                )}
              </Typography>
            </Stack>
          </Paper>
        ))}
      </Stack>
      <ExpenseAdvanceRequestDialog
        open={requestOpen}
        initialDisplayName={initialDisplayName}
        onClose={() => setRequestOpen(false)}
        onCreated={() => void reload()}
      />
    </SectionCard>
  );
}
