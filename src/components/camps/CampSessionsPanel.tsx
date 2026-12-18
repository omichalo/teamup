"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Alert,
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import EventAvailableOutlined from "@mui/icons-material/EventAvailableOutlined";
import { ResponsiveDialog, SectionCard } from "@/components/ui";
import {
  formatCampDateLong,
  formatSessionTimeRange,
  parseTimeToMinutes,
  formatMinutesAsTime,
} from "@/lib/camps/format";
import type { CampSession } from "@/lib/camps/types";
import { createCampSession, deleteCampSession, patchCampSession } from "./camp-api";

type Props = {
  stageId: string;
  stageStartDate?: string;
  sessions: CampSession[];
  canManage: boolean;
  onChanged: () => Promise<void>;
};

export function CampSessionsPanel({
  stageId,
  stageStartDate = "",
  sessions,
  canManage,
  onChanged,
}: Props) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CampSession | null>(null);
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("12:00");
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const resetForm = (session?: CampSession | null) => {
    if (session) {
      setEditing(session);
      setDate(session.date);
      setStartTime(formatMinutesAsTime(session.startMinutes));
      setEndTime(formatMinutesAsTime(session.endMinutes));
      setLabel(session.label);
    } else {
      setEditing(null);
      setDate(stageStartDate);
      setStartTime("09:00");
      setEndTime("12:00");
      setLabel("");
    }
    setError(null);
  };

  const handleSave = async () => {
    const startMinutes = parseTimeToMinutes(startTime);
    const endMinutes = parseTimeToMinutes(endTime);
    if (startMinutes == null || endMinutes == null) {
      setError("Horaires invalides (HH:MM)");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await patchCampSession(editing.id, {
          date,
          startMinutes,
          endMinutes,
          label: label.trim(),
        });
      } else {
        await createCampSession(stageId, {
          date,
          startMinutes,
          endMinutes,
          ...(label.trim() ? { label: label.trim() } : {}),
        });
      }
      setOpen(false);
      resetForm(null);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (session: CampSession) => {
    if (!window.confirm(`Supprimer le créneau du ${formatCampDateLong(session.date)} ?`)) {
      return;
    }
    try {
      await deleteCampSession(session.id);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suppression impossible");
    }
  };

  return (
    <Stack spacing={2}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
      >
        <Typography variant="h6" component="h2" sx={{ color: "primary.main" }}>
          Créneaux
        </Typography>
        {canManage ? (
          <Button
            variant="contained"
            onClick={() => {
              resetForm(null);
              setOpen(true);
            }}
            sx={{ alignSelf: { xs: "stretch", sm: "auto" } }}
          >
            Ajouter un créneau
          </Button>
        ) : null}
      </Stack>

      {sessions.length === 0 ? (
        <Alert severity="info">
          {canManage
            ? "Ajoutez les séances du stage avant d'inscrire les participants."
            : "Aucun créneau pour ce stage."}
        </Alert>
      ) : (
        <Stack spacing={1.25}>
          {sessions.map((session) => (
            <SectionCard
              key={session.id}
              padding="compact"
              sx={{
                "&:hover": {
                  borderColor: "primary.light",
                  boxShadow: (theme) =>
                    `0 0 0 1px ${theme.palette.primary.main}18`,
                },
              }}
            >
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1.5}
                alignItems={{ sm: "center" }}
                justifyContent="space-between"
              >
                <Stack
                  direction="row"
                  spacing={1.5}
                  alignItems="flex-start"
                  sx={{ minWidth: 0, flex: 1 }}
                >
                  <Stack
                    alignItems="center"
                    justifyContent="center"
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 2,
                      flexShrink: 0,
                      bgcolor: "rgba(40, 48, 109, 0.06)",
                      color: "primary.main",
                    }}
                  >
                    <EventAvailableOutlined fontSize="small" />
                  </Stack>
                  <Stack spacing={0.25} sx={{ minWidth: 0 }}>
                    <Typography fontWeight={700} sx={{ wordBreak: "break-word" }}>
                      {formatCampDateLong(session.date)}
                    </Typography>
                    <Typography color="text.secondary" variant="body2">
                      {formatSessionTimeRange(
                        session.startMinutes,
                        session.endMinutes
                      )}
                      {session.label ? ` · ${session.label}` : ""}
                    </Typography>
                  </Stack>
                </Stack>
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  flexWrap="wrap"
                  useFlexGap
                  sx={{
                    width: { xs: "100%", sm: "auto" },
                    justifyContent: { xs: "stretch", sm: "flex-end" },
                  }}
                >
                  <Button
                    component={Link}
                    href={`/club/stages/seance?sessionId=${session.id}`}
                    variant="outlined"
                    size="small"
                    sx={{ flex: { xs: "1 1 auto", sm: "0 0 auto" } }}
                  >
                    Pointer
                  </Button>
                  {canManage ? (
                    <>
                      <Button
                        size="small"
                        onClick={() => {
                          resetForm(session);
                          setOpen(true);
                        }}
                        sx={{ flex: { xs: "1 1 auto", sm: "0 0 auto" } }}
                      >
                        Modifier
                      </Button>
                      <IconButton
                        aria-label="Supprimer le créneau"
                        onClick={() => void handleDelete(session)}
                        color="default"
                        sx={{
                          border: 1,
                          borderColor: "divider",
                          borderRadius: 2,
                        }}
                      >
                        <DeleteOutline />
                      </IconButton>
                    </>
                  ) : null}
                </Stack>
              </Stack>
            </SectionCard>
          ))}
        </Stack>
      )}

      <ResponsiveDialog
        open={open}
        onClose={() => !saving && setOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {editing ? "Modifier le créneau" : "Nouveau créneau"}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label="Début"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                label="Fin"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
            </Stack>
            <TextField
              label="Libellé (optionnel)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              fullWidth
              placeholder="Ex. Matin gymnase"
            />
          </Stack>
        </DialogContent>
        <DialogActions
          sx={{
            flexDirection: { xs: "column-reverse", sm: "row" },
            alignItems: { xs: "stretch", sm: "center" },
            gap: 1,
            px: 3,
            pb: 2,
          }}
        >
          <Button onClick={() => setOpen(false)} disabled={saving}>
            Annuler
          </Button>
          <Button
            variant="contained"
            onClick={() => void handleSave()}
            disabled={saving || !date}
          >
            Enregistrer
          </Button>
        </DialogActions>
      </ResponsiveDialog>
    </Stack>
  );
}
