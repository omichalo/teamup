"use client";

import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormLabel from "@mui/material/FormLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ExpenseAdvanceRemainderAction } from "@/lib/expenses/advances/types";
import type { ExpenseClaim } from "@/lib/expenses/types";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import {
  fetchClaimAdvancePreview,
  type ExpenseAdvancePreview,
} from "./expense-advance-api";

type Props = {
  claim: ExpenseClaim;
  remainderAction: ExpenseAdvanceRemainderAction | "";
  onRemainderActionChange: (value: ExpenseAdvanceRemainderAction) => void;
  onPreviewChange?: (preview: ExpenseAdvancePreview | null) => void;
};

export function ExpenseManageAdvanceRecap({
  claim,
  remainderAction,
  onRemainderActionChange,
  onPreviewChange,
}: Props) {
  const [preview, setPreview] = useState<ExpenseAdvancePreview | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchClaimAdvancePreview(claim.id)
      .then((next) => {
        if (!cancelled) {
          setPreview(next);
          onPreviewChange?.(next);
        }
      })
      .catch(() => {
        if (!cancelled) {
          const fallback = {
            openAdvanceCents: 0,
            allocatedCents: 0,
            netPayableCents: claim.totalTtcCents,
            remainderCents: 0,
            leftoverOpenCents: 0,
            pendingSubmittedCount: 0,
            allocations: [],
            frozen: false,
          };
          setPreview(fallback);
          onPreviewChange?.(fallback);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [claim.id, claim.status, claim.totalTtcCents, onPreviewChange]);

  if (!preview) {
    return null;
  }
  if (preview.allocatedCents <= 0 && preview.openAdvanceCents <= 0) {
    return null;
  }

  return (
    <Stack spacing={1.25}>
      <Alert severity="info">
        <Typography variant="body2">
          Avance {preview.frozen ? "imputée" : "ouverte"} :{" "}
          {formatCentsAsEuros(preview.openAdvanceCents)}
          {" · "}
          Déduction : {formatCentsAsEuros(preview.allocatedCents)}
          {" · "}
          Net à rembourser : {formatCentsAsEuros(preview.netPayableCents)}
        </Typography>
        {!preview.frozen && preview.pendingSubmittedCount > 0 ? (
          <Typography variant="body2" sx={{ mt: 0.5 }}>
            {preview.pendingSubmittedCount} autre
            {preview.pendingSubmittedCount > 1 ? "s" : ""} note
            {preview.pendingSubmittedCount > 1 ? "s" : ""} de ce membre
            {preview.pendingSubmittedCount > 1 ? " sont" : " est"} aussi en
            attente. L’imputation se fait à la validation, dans l’ordre où vous
            validez.
          </Typography>
        ) : null}
        {!preview.frozen &&
        preview.leftoverOpenCents > preview.remainderCents ? (
          <Typography variant="body2" sx={{ mt: 0.5 }}>
            D’autres avances restent disponibles pour une prochaine note :{" "}
            {formatCentsAsEuros(
              preview.leftoverOpenCents - preview.remainderCents
            )}
            .
          </Typography>
        ) : null}
      </Alert>
      {!preview.frozen &&
      claim.status === "submitted" &&
      preview.remainderCents > 0 ? (
        <FormControl>
          <FormLabel id="advance-remainder">
            Reliquat d’avance ({formatCentsAsEuros(preview.remainderCents)})
          </FormLabel>
          <RadioGroup
            aria-labelledby="advance-remainder"
            value={remainderAction}
            onChange={(e) =>
              onRemainderActionChange(
                e.target.value as ExpenseAdvanceRemainderAction
              )
            }
          >
            <FormControlLabel
              value="keep_open"
              control={<Radio />}
              label="Laisser ouvert pour une prochaine note"
            />
            <FormControlLabel
              value="due"
              control={<Radio />}
              label="Demander le retour au club"
            />
          </RadioGroup>
        </FormControl>
      ) : null}
    </Stack>
  );
}
