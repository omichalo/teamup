"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import { expenseExportUrl } from "@/components/expenses/expense-api";

function downloadCsv(fileName: string, content: string): void {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function AccountingExpenseExportPanel() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastCount, setLastCount] = useState<number | null>(null);

  const handleExport = async () => {
    setExporting(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("status", "approved,reimbursed");
      if (from) {
        params.set("from", from);
      }
      if (to) {
        params.set("to", to);
      }
      const res = await fetch(expenseExportUrl(params.toString()), {
        method: "GET",
        credentials: "same-origin",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(data.error || "Export impossible");
      }
      const csv = await res.text();
      const dataRows = csv
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      // En-tête + lignes d'écritures
      setLastCount(Math.max(0, dataRows.length - 1));
      downloadCsv("notes-de-frais-sage.csv", csv);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export impossible");
    } finally {
      setExporting(false);
    }
  };

  return (
    <Paper variant="outlined" sx={{ p: 2.5, mb: 2 }}>
      <Typography variant="h6" gutterBottom>
        Notes de frais
      </Typography>
      <Typography color="text.secondary" variant="body2" sx={{ mb: 2 }}>
        CSV Sage des notes validées et remboursées (hors file trésorier). Bornes
        de dates optionnelles sur la date de soumission / mise à jour filtrée
        côté export.
      </Typography>
      <Stack spacing={2}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <TextField
            label="Du"
            type="date"
            size="small"
            InputLabelProps={{ shrink: true }}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            fullWidth
          />
          <TextField
            label="Au"
            type="date"
            size="small"
            InputLabelProps={{ shrink: true }}
            value={to}
            onChange={(e) => setTo(e.target.value)}
            fullWidth
          />
        </Stack>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center" }}>
          <Button
            variant="contained"
            startIcon={
              exporting ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <DownloadOutlinedIcon />
              )
            }
            onClick={() => void handleExport()}
            disabled={exporting}
          >
            {exporting ? "Export…" : "Exporter notes de frais (CSV)"}
          </Button>
          {lastCount !== null && !error ? (
            <Typography variant="body2" color="text.secondary">
              Dernier export : {lastCount} ligne(s) CSV
            </Typography>
          ) : null}
        </Box>
        {error ? <Alert severity="error">{error}</Alert> : null}
      </Stack>
    </Paper>
  );
}
