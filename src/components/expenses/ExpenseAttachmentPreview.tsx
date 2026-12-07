"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import type { ExpenseAttachment } from "@/lib/expenses/types";
import { expenseAttachmentUrl } from "./expense-api";

function isImageMime(mimeType: string): boolean {
  return mimeType.startsWith("image/");
}

function isPdfMime(mimeType: string): boolean {
  return mimeType === "application/pdf";
}

type Props = {
  claimId: string;
  attachments: ExpenseAttachment[];
  /** Suppression unitaire (brouillon / note refusée uniquement). */
  canRemove?: boolean;
  busy?: boolean;
  onRemove?: (attachmentId: string) => void;
};

/**
 * Liste des justificatifs avec aperçu in-app (image / PDF) + téléchargement.
 * Évite l'onglet navigateur « vide » pour les images très petites ou mal servies.
 */
export function ExpenseAttachmentPreview({
  claimId,
  attachments,
  canRemove = false,
  busy = false,
  onRemove,
}: Props) {
  const [preview, setPreview] = useState<ExpenseAttachment | null>(null);

  if (attachments.length === 0) {
    return null;
  }

  const previewUrl = preview
    ? expenseAttachmentUrl(claimId, preview.id, "inline")
    : null;
  const downloadUrl = preview
    ? expenseAttachmentUrl(claimId, preview.id, "attachment")
    : null;

  return (
    <>
      <Stack spacing={1}>
        {attachments.map((att) => {
          const image = isImageMime(att.mimeType);
          const pdf = isPdfMime(att.mimeType);
          return (
            <Stack
              key={att.id}
              direction="row"
              spacing={1}
              alignItems="center"
              flexWrap="wrap"
              useFlexGap
              sx={{
                border: 1,
                borderColor: "divider",
                borderRadius: 1.5,
                px: 1.25,
                py: 0.75,
                bgcolor: "background.paper",
              }}
            >
              {image ? (
                <ImageOutlinedIcon fontSize="small" color="action" />
              ) : (
                <PictureAsPdfOutlinedIcon fontSize="small" color="action" />
              )}
              <Typography
                variant="body2"
                sx={{ flex: 1, minWidth: 0 }}
                noWrap
                title={att.fileName}
              >
                {att.fileName}
              </Typography>
              {image || pdf ? (
                <Button
                  size="small"
                  startIcon={<VisibilityOutlinedIcon />}
                  onClick={() => setPreview(att)}
                >
                  Aperçu
                </Button>
              ) : null}
              <Tooltip title="Télécharger">
                <IconButton
                  size="small"
                  component="a"
                  href={expenseAttachmentUrl(claimId, att.id, "attachment")}
                  aria-label={`Télécharger ${att.fileName}`}
                >
                  <DownloadOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              {canRemove && onRemove ? (
                <Tooltip title="Supprimer ce justificatif">
                  <span>
                    <IconButton
                      size="small"
                      color="error"
                      disabled={busy}
                      aria-label={`Supprimer ${att.fileName}`}
                      onClick={() => {
                        const ok = window.confirm(
                          `Supprimer le justificatif « ${att.fileName} » ?`
                        );
                        if (!ok) {
                          return;
                        }
                        if (preview?.id === att.id) {
                          setPreview(null);
                        }
                        onRemove(att.id);
                      }}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
              ) : null}
            </Stack>
          );
        })}
      </Stack>

      <Dialog
        open={preview !== null}
        onClose={() => setPreview(null)}
        fullWidth
        maxWidth="md"
        PaperProps={{ sx: { borderRadius: 2.5 } }}
      >
        <DialogTitle sx={{ pr: 6 }}>
          {preview?.fileName ?? "Justificatif"}
          <IconButton
            aria-label="Fermer"
            onClick={() => setPreview(null)}
            sx={{ position: "absolute", right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ bgcolor: "grey.100", minHeight: 280 }}>
          {preview && previewUrl && isImageMime(preview.mimeType) ? (
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                minHeight: 240,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- blob auth via cookie session */}
              <img
                src={previewUrl}
                alt={preview.fileName}
                style={{
                  maxWidth: "100%",
                  maxHeight: "70vh",
                  objectFit: "contain",
                  background: "#fff",
                  borderRadius: 8,
                }}
              />
            </Box>
          ) : null}
          {preview && previewUrl && isPdfMime(preview.mimeType) ? (
            <Box
              component="iframe"
              title={preview.fileName}
              src={previewUrl}
              sx={{
                width: "100%",
                height: { xs: "60vh", sm: "70vh" },
                border: 0,
                borderRadius: 1,
                bgcolor: "background.paper",
              }}
            />
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 2, py: 1.5 }}>
          {downloadUrl ? (
            <Button
              href={downloadUrl}
              startIcon={<DownloadOutlinedIcon />}
            >
              Télécharger
            </Button>
          ) : null}
          {previewUrl ? (
            <Button
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              variant="outlined"
            >
              Ouvrir dans un onglet
            </Button>
          ) : null}
          <Button onClick={() => setPreview(null)}>Fermer</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
