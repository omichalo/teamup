"use client";

import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ExpenseClaim } from "@/lib/expenses/types";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import {
  fetchMyAdvancePreview,
  type ExpenseAdvancePreview,
} from "./expense-advance-api";

type Props = {
  totalTtcCents: number;
  claim: ExpenseClaim | null;
};

export function ExpenseClaimAdvancePreview({ totalTtcCents, claim }: Props) {
  const [preview, setPreview] = useState<ExpenseAdvancePreview | null>(null);
  const frozen = Boolean(
    claim && (claim.status === "approved" || claim.status === "reimbursed")
  );

  useEffect(() => {
    if (frozen && claim) {
      const allocatedCents = claim.advanceAllocations.reduce(
        (sum, row) => sum + row.amountCents,
        0
      );
      setPreview({
        openAdvanceCents: allocatedCents,
        allocatedCents,
        netPayableCents: claim.netPayableCents ?? claim.totalTtcCents,
        remainderCents: 0,
        leftoverOpenCents: 0,
        pendingSubmittedCount: 0,
        allocations: claim.advanceAllocations,
        frozen: true,
      });
      return;
    }
    if (totalTtcCents <= 0) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    void fetchMyAdvancePreview(totalTtcCents, claim?.id)
      .then((next) => {
        if (!cancelled) {
          setPreview(next);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreview(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [claim, frozen, totalTtcCents]);

  if (!preview) {
    return null;
  }
  if (!preview.frozen && preview.openAdvanceCents <= 0) {
    return null;
  }
  if (preview.frozen && preview.allocatedCents <= 0) {
    return null;
  }

  return (
    <Alert severity="info">
      <Stack spacing={0.5}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {preview.frozen
            ? "Avance imputée à la validation"
            : "Aperçu estimé : le montant définitif est figé à la validation"}
        </Typography>
        <Typography variant="body2">
          Avance {preview.frozen ? "imputée" : "disponible"} :{" "}
          {formatCentsAsEuros(
            preview.frozen ? preview.allocatedCents : preview.openAdvanceCents
          )}
          {" · "}
          Déduction estimée : {formatCentsAsEuros(preview.allocatedCents)}
          {" · "}
          Net à rembourser : {formatCentsAsEuros(preview.netPayableCents)}
        </Typography>
        {!preview.frozen && preview.leftoverOpenCents > 0 ? (
          <Typography variant="body2">
            Il resterait {formatCentsAsEuros(preview.leftoverOpenCents)} d’avance
            après cette note.
          </Typography>
        ) : null}
        {!preview.frozen && preview.pendingSubmittedCount > 0 ? (
          <Typography variant="body2">
            Une autre note est déjà en attente de validation : le solde
            réellement déduit pourra être plus bas.
          </Typography>
        ) : null}
      </Stack>
    </Alert>
  );
}
