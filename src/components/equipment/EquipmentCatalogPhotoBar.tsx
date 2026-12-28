"use client";

import { useState } from "react";
import { Alert, Button, LinearProgress, Stack, Typography } from "@mui/material";
import { SectionCard } from "@/components/ui";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import { importRgSportPhotos } from "./equipment-api";

export function EquipmentCatalogPhotoBar({
  missingCount,
  onImported,
}: {
  missingCount: number;
  onImported: () => Promise<void>;
}) {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);

  async function runImport() {
    setRunning(true);
    setError(null);
    setSummary(null);
    let imported = 0;
    let skipped = 0;
    let failed = 0;
    const excludeIds: string[] = [];
    try {
      for (let step = 0; step < 30; step += 1) {
        const result = await importRgSportPhotos({ excludeIds, limit: 6 });
        imported += result.imported;
        skipped += result.skipped;
        failed += result.failed;
        excludeIds.push(...result.processedIds);
        await onImported();
        if (result.remaining === 0) break;
      }
      setSummary(
        `${imported} article${imported > 1 ? "s" : ""} mis à jour depuis RG Sport. ${skipped} article${
          skipped > 1 ? "s" : ""
        } sans correspondance sûre, ${failed} échec${
          failed > 1 ? "s" : ""
        }. Vous pouvez ajouter ou remplacer une photo à la main.`
      );
    } catch (err) {
      setError(
        requestErrorMessage(err, "Import des photos impossible") ??
          "Import des photos impossible"
      );
    } finally {
      setRunning(false);
    }
  }

  return (
    <SectionCard title="Photos catalogue" padding="compact">
      <Stack spacing={1.5}>
        <Typography variant="body2" color="text.secondary">
          {missingCount > 0
            ? `${missingCount} article${missingCount > 1 ? "s" : ""} sans photo. Vous pouvez en ajouter une, ou récupérer photos, galerie et référence RG Sport.`
            : "Vous pouvez récupérer les autres photos et la référence RG Sport, ou remplacer une photo à la main."}
        </Typography>
        <Button
          variant="outlined"
          disabled={running}
          onClick={() => {
            void runImport();
          }}
          sx={{ minHeight: 48, width: { xs: "100%", sm: "auto" }, alignSelf: { sm: "flex-start" } }}
        >
          Récupérer photos et références RG Sport
        </Button>
        {running ? <LinearProgress /> : null}
        {error ? <Alert severity="error">{error}</Alert> : null}
        {summary ? <Alert severity="info">{summary}</Alert> : null}
      </Stack>
    </SectionCard>
  );
}
