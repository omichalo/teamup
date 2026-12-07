"use client";

import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { expensePdfUrl } from "./expense-api";

type Props = {
  claimId: string;
  size?: "small" | "medium";
  /** Compact : boutons texte sans groupement lourd. */
  compact?: boolean;
};

/** Ouvrir (inline) ou télécharger le PDF récapitulatif. */
export function ExpensePdfActions({
  claimId,
  size = "small",
  compact = false,
}: Props) {
  return (
    <Stack
      direction="row"
      spacing={1}
      flexWrap="wrap"
      useFlexGap
      aria-label="Actions PDF"
    >
      <Button
        size={size}
        variant={compact ? "text" : "outlined"}
        href={expensePdfUrl(claimId, "inline")}
        target="_blank"
        rel="noreferrer"
        startIcon={<VisibilityOutlinedIcon fontSize="small" />}
      >
        Voir le PDF
      </Button>
      <Button
        size={size}
        variant={compact ? "text" : "outlined"}
        href={expensePdfUrl(claimId, "attachment")}
        startIcon={<DownloadOutlinedIcon fontSize="small" />}
      >
        Télécharger
      </Button>
    </Stack>
  );
}
