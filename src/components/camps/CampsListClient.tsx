"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Add from "@mui/icons-material/Add";
import { PageHeader, SectionCard, ResponsiveDialog } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import {
  CAMP_STAGE_STATUS_LABELS,
  type CampStageStatus,
} from "@/lib/camps/constants";
import { formatCampDateLabel } from "@/lib/camps/format";
import type { CampStageListItem } from "@/lib/camps/types";
import { createCampStage, fetchCampStages } from "./camp-api";

export function CampsListClient() {
  const { isAdmin, isSecretary } = useAuth();
  const canManage = isAdmin || isSecretary;

  const [stages, setStages] = useState<CampStageListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState<CampStageStatus>("open");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStages(await fetchCampStages());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chargement impossible");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async () => {
    setSaving(true);
    setError(null);
    try {
      const stage = await createCampStage({ title, startDate, endDate, status });
      setCreateOpen(false);
      setTitle("");
      setStartDate("");
      setEndDate("");
      setStatus("open");
      window.location.href = `/club/stages/${stage.id}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Création impossible");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        eyebrow="Club"
        title="Stages"
        subtitle={
          canManage
            ? "Créez un stage, ajoutez les créneaux et inscrivez les participants."
            : "Consultez les stages, les inscrits et pointez les présences aux séances."
        }
        actions={
          canManage ? (
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => setCreateOpen(true)}
            >
              Nouveau stage
            </Button>
          ) : undefined
        }
      />

      {error ? <Alert severity="error">{error}</Alert> : null}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : stages.length === 0 ? (
        <Alert severity="info">
          {canManage
            ? "Aucun stage pour le moment. Créez le premier pour ajouter des créneaux et des inscrits."
            : "Aucun stage n'est ouvert pour le moment."}
        </Alert>
      ) : (
        <Stack spacing={1.5}>
          {stages.map((stage) => (
            <SectionCard key={stage.id}>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                alignItems={{ sm: "center" }}
                justifyContent="space-between"
              >
                <Stack spacing={0.5} sx={{ minWidth: 0 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="h6" component="h2">
                      {stage.title}
                    </Typography>
                    <Chip
                      size="small"
                      label={CAMP_STAGE_STATUS_LABELS[stage.status]}
                      color={
                        stage.status === "open"
                          ? "success"
                          : stage.status === "closed"
                            ? "default"
                            : "warning"
                      }
                    />
                  </Stack>
                  <Typography color="text.secondary">
                    {formatCampDateLabel(stage.startDate)} →{" "}
                    {formatCampDateLabel(stage.endDate)} · {stage.sessionCount}{" "}
                    créneau{stage.sessionCount === 1 ? "" : "x"} ·{" "}
                    {stage.enrollmentCount} inscrit
                    {stage.enrollmentCount === 1 ? "" : "s"}
                  </Typography>
                </Stack>
                <Button
                  component={Link}
                  href={`/club/stages/${stage.id}`}
                  variant="outlined"
                >
                  Ouvrir
                </Button>
              </Stack>
            </SectionCard>
          ))}
        </Stack>
      )}

      <ResponsiveDialog
        open={createOpen}
        onClose={() => !saving && setCreateOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Nouveau stage</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Titre"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Date de début"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label="Date de fin"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              select
              label="Statut"
              value={status}
              onChange={(e) => setStatus(e.target.value as CampStageStatus)}
              fullWidth
            >
              {(Object.keys(CAMP_STAGE_STATUS_LABELS) as CampStageStatus[]).map(
                (key) => (
                  <MenuItem key={key} value={key}>
                    {CAMP_STAGE_STATUS_LABELS[key]}
                  </MenuItem>
                )
              )}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)} disabled={saving}>
            Annuler
          </Button>
          <Button
            variant="contained"
            onClick={() => void handleCreate()}
            disabled={saving || !title.trim() || !startDate || !endDate}
          >
            Créer
          </Button>
        </DialogActions>
      </ResponsiveDialog>
    </Stack>
  );
}
