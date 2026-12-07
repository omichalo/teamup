"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormHelperText from "@mui/material/FormHelperText";
import Stack from "@mui/material/Stack";
import AttachFileOutlinedIcon from "@mui/icons-material/AttachFileOutlined";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import { useCanCaptureExpensePhoto } from "./useCanCaptureExpensePhoto";

type Props = {
  hasAttachment: boolean;
  busy: boolean;
  onUpload: (file: File | null) => void;
};

function pickFirstFile(
  files: FileList | null,
  onUpload: (file: File | null) => void
): void {
  onUpload(files?.[0] ?? null);
}

export function ExpenseAttachmentPickers({
  hasAttachment,
  busy,
  onUpload,
}: Props) {
  const canCapture = useCanCaptureExpensePhoto();

  return (
    <Box>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        {canCapture ? (
          <Button
            component="label"
            variant={hasAttachment ? "outlined" : "contained"}
            disabled={busy}
            startIcon={<PhotoCameraOutlinedIcon />}
          >
            {hasAttachment ? "Nouvelle photo" : "Prendre une photo"}
            <input
              hidden
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={(e) => {
                pickFirstFile(e.target.files, onUpload);
                e.target.value = "";
              }}
            />
          </Button>
        ) : null}
        <Button
          component="label"
          variant={hasAttachment || canCapture ? "outlined" : "contained"}
          color={hasAttachment || canCapture ? "inherit" : "primary"}
          disabled={busy}
          startIcon={<AttachFileOutlinedIcon />}
        >
          {hasAttachment ? "Ajouter un fichier" : "Choisir un fichier"}
          <input
            hidden
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(e) => {
              pickFirstFile(e.target.files, onUpload);
              e.target.value = "";
            }}
          />
        </Button>
      </Stack>
      {!hasAttachment ? (
        <FormHelperText>
          {canCapture
            ? "Photo ou PDF — requis pour soumettre"
            : "Image ou PDF — requis pour soumettre"}
        </FormHelperText>
      ) : null}
    </Box>
  );
}
