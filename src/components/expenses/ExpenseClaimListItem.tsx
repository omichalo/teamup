"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import type { ExpenseClaim } from "@/lib/expenses/types";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { expensePdfUrl } from "./expense-api";
import { expenseClaimNextStep } from "@/lib/expenses/claim-presentation";
import {
  expenseClaimMetaLine,
  expenseClaimPrimaryActionLabel,
} from "./expense-claim-list-helpers";
import { ExpenseStatusChip } from "./ExpenseStatusChip";

type Props = {
  claim: ExpenseClaim;
  onOpen: () => void;
};

/** Largeur réservée au montant pour aligner toutes les cartes (brouillon → remboursée). */
const AMOUNT_COL_WIDTH = { xs: "6.75rem", sm: "7.5rem" };
/** Largeur réservée à l'icône PDF (placeholder si absent). */
const PDF_SLOT_WIDTH = 34;
/** Largeur mini du CTA pour limiter les sauts Continuer / Corriger / Consulter. */
const PRIMARY_CTA_MIN_WIDTH = { xs: "7.5rem", sm: "8.25rem" };

export function ExpenseClaimListItem({ claim, onOpen }: Props) {
  const primaryLabel = expenseClaimPrimaryActionLabel(claim);
  const nextStep = expenseClaimNextStep(claim);
  const isEditable =
    claim.status === "draft" || claim.status === "rejected";
  const hasPdf = claim.status !== "draft";
  const needsAction = claim.status === "draft" || claim.status === "rejected";

  return (
    <Paper
      component="article"
      variant="outlined"
      sx={{
        borderRadius: 2.5,
        overflow: "hidden",
        borderColor: "divider",
        transition: "border-color 0.15s ease, box-shadow 0.15s ease",
        "&:hover": {
          borderColor: "primary.main",
          boxShadow: (theme) => `0 0 0 1px ${theme.palette.primary.main}22`,
        },
      }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr) auto",
            sm: `minmax(0, 1fr) ${AMOUNT_COL_WIDTH.sm} auto`,
          },
          gridTemplateRows: { xs: "auto auto", sm: "auto" },
          columnGap: { xs: 1.5, sm: 2 },
          rowGap: { xs: 1.5, sm: 0 },
          alignItems: "center",
          p: { xs: 2, sm: 2.25 },
        }}
      >
        <Box
          role="button"
          tabIndex={0}
          onClick={onOpen}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onOpen();
            }
          }}
          sx={{
            minWidth: 0,
            gridColumn: { xs: "1 / 2", sm: "1 / 2" },
            cursor: "pointer",
            outline: "none",
            borderRadius: 1.5,
            "&:focus-visible": {
              boxShadow: (theme) =>
                `0 0 0 2px ${theme.palette.background.paper}, 0 0 0 4px ${theme.palette.primary.main}`,
            },
          }}
        >
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{ mb: 0.75 }}
          >
            <ExpenseStatusChip status={claim.status} />
          </Stack>
          <Typography
            variant="subtitle1"
            sx={{
              fontWeight: 700,
              lineHeight: 1.3,
              mb: 0.5,
            }}
          >
            {claim.mission}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {expenseClaimMetaLine(claim)}
            {claim.location ? ` · ${claim.location}` : ""}
          </Typography>
          {nextStep ? (
            <Typography
              variant="body2"
              sx={{
                mt: 0.5,
                color: needsAction ? "warning.dark" : "text.secondary",
                fontWeight: needsAction ? 600 : 400,
              }}
            >
              {nextStep}
            </Typography>
          ) : null}
        </Box>

        <Typography
          variant="h6"
          component="p"
          sx={{
            gridColumn: { xs: "2 / 3", sm: "2 / 3" },
            gridRow: { xs: "1 / 2", sm: "auto" },
            alignSelf: { xs: "start", sm: "center" },
            width: AMOUNT_COL_WIDTH,
            m: 0,
            pt: { xs: 0.25, sm: 0 },
            fontWeight: 700,
            whiteSpace: "nowrap",
            textAlign: "right",
            fontVariantNumeric: "tabular-nums",
            color: "text.primary",
          }}
        >
          {formatCentsAsEuros(claim.totalTtcCents)}
        </Typography>

        <Stack
          direction="row"
          spacing={0.75}
          alignItems="center"
          justifyContent="flex-end"
          sx={{
            gridColumn: { xs: "1 / -1", sm: "3 / 4" },
            flexShrink: 0,
            borderTop: { xs: 1, sm: 0 },
            borderColor: "divider",
            pt: { xs: 1.5, sm: 0 },
          }}
        >
          <Box
            sx={{
              width: PDF_SLOT_WIDTH,
              height: PDF_SLOT_WIDTH,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {hasPdf ? (
              <Tooltip title="Ouvrir le PDF récapitulatif">
                <IconButton
                  size="small"
                  component="a"
                  href={expensePdfUrl(claim.id, "inline")}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Ouvrir le PDF"
                  onClick={(e) => e.stopPropagation()}
                >
                  <PictureAsPdfOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            ) : null}
          </Box>
          <Button
            variant={isEditable ? "contained" : "outlined"}
            size="small"
            onClick={onOpen}
            endIcon={<ChevronRightIcon />}
            sx={{ minWidth: PRIMARY_CTA_MIN_WIDTH }}
          >
            {primaryLabel}
          </Button>
        </Stack>
      </Box>
    </Paper>
  );
}
