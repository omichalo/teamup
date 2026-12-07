"use client";

import { createPortal } from "react-dom";
import { useLayoutEffect, useState } from "react";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";

export const EXPENSE_CLAIM_DIALOG_ACTIONS_ID = "expense-claim-dialog-actions";

type Props = {
  editable: boolean;
  busy: boolean;
  canDeleteDraft: boolean;
  onCancel: () => void;
  onSave: () => void;
  onSubmit: () => void;
  onDeleteDraft: () => void;
};

function FooterButtons({
  editable,
  busy,
  canDeleteDraft,
  onCancel,
  onSave,
  onSubmit,
  onDeleteDraft,
}: Props) {
  return (
    <Stack
      direction={{ xs: "column-reverse", sm: "row" }}
      spacing={1}
      justifyContent="space-between"
      alignItems={{ sm: "center" }}
      sx={{ width: "100%" }}
    >
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        <Button onClick={onCancel} disabled={busy} color="inherit">
          Fermer
        </Button>
        {canDeleteDraft ? (
          <Button
            color="error"
            disabled={busy}
            onClick={onDeleteDraft}
          >
            Supprimer le brouillon
          </Button>
        ) : null}
      </Stack>
      {editable ? (
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button variant="outlined" disabled={busy} onClick={onSave}>
            Enregistrer
          </Button>
          <Button variant="contained" disabled={busy} onClick={onSubmit}>
            Soumettre pour validation
          </Button>
        </Stack>
      ) : null}
    </Stack>
  );
}

/** Pied d'actions : porté dans DialogActions si le slot dialog est présent. */
export function ExpenseClaimFormFooter(props: Props) {
  const [actionsSlot, setActionsSlot] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    setActionsSlot(document.getElementById(EXPENSE_CLAIM_DIALOG_ACTIONS_ID));
  }, []);

  const buttons = <FooterButtons {...props} />;

  if (actionsSlot) {
    return createPortal(buttons, actionsSlot);
  }

  return null;
}
