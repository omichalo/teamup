"use client";

import { useMemo, useState } from "react";
import {
  Alert,
  Avatar,
  Button,
  Chip,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { SectionCard } from "@/components/ui";
import { formatPersonDisplayName } from "@/lib/shared/person-name-format";
import { toFrenchPhoneMaskedDisplay } from "@/lib/club-registration/phone-fr";
import type { CampEnrollment, CampSession } from "@/lib/camps/types";
import { patchCampEnrollment } from "./camp-api";
import { CampEnrollmentDialog } from "./CampEnrollmentDialog";

type Props = {
  stageId: string;
  sessions: CampSession[];
  enrollments: CampEnrollment[];
  canManage: boolean;
  onChanged: () => Promise<void>;
};

function initials(firstName: string, lastName: string): string {
  const a = firstName.trim().charAt(0);
  const b = lastName.trim().charAt(0);
  return `${a}${b}`.toUpperCase() || "?";
}

export function CampEnrollmentsPanel({
  stageId,
  sessions,
  enrollments,
  canManage,
  onChanged,
}: Props) {
  const [filter, setFilter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CampEnrollment | null>(null);
  const [error, setError] = useState<string | null>(null);

  const active = useMemo(
    () => enrollments.filter((e) => e.status === "active"),
    [enrollments]
  );

  const visible = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    if (!needle) return active;
    return active.filter((e) => {
      const name = formatPersonDisplayName(e.person.firstName, e.person.lastName);
      return (
        name.toLowerCase().includes(needle) ||
        e.person.email.toLowerCase().includes(needle)
      );
    });
  }, [active, filter]);

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (enrollment: CampEnrollment) => {
    setEditing(enrollment);
    setDialogOpen(true);
  };

  const cancelEnrollment = async (enrollment: CampEnrollment) => {
    const name = formatPersonDisplayName(
      enrollment.person.firstName,
      enrollment.person.lastName
    );
    if (!window.confirm(`Annuler l'inscription de ${name} ?`)) return;
    setError(null);
    try {
      await patchCampEnrollment(enrollment.id, { status: "cancelled" });
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Annulation impossible");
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
          Inscrits ({active.length})
        </Typography>
        {canManage ? (
          <Button
            variant="contained"
            onClick={openCreate}
            disabled={sessions.length === 0}
            sx={{ alignSelf: { xs: "stretch", sm: "auto" } }}
          >
            Inscrire
          </Button>
        ) : null}
      </Stack>

      {sessions.length === 0 ? (
        <Alert severity="info">
          Ajoutez d&apos;abord les créneaux du stage pour pouvoir inscrire des
          participants.
        </Alert>
      ) : null}

      <TextField
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filtrer la liste…"
        size="medium"
        fullWidth
        inputProps={{ "aria-label": "Filtrer les inscrits" }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" color="action" />
            </InputAdornment>
          ),
        }}
      />

      {visible.length === 0 ? (
        <Alert severity="info">
          {active.length === 0
            ? canManage
              ? "Aucun inscrit. Recherchez un adhérent ou saisissez un extérieur."
              : "Aucun inscrit pour ce stage."
            : "Aucun résultat pour ce filtre."}
        </Alert>
      ) : (
        <Stack spacing={1.25}>
          {visible.map((enrollment) => {
            const name = formatPersonDisplayName(
              enrollment.person.firstName,
              enrollment.person.lastName
            );
            return (
              <SectionCard
                key={enrollment.id}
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
                  justifyContent="space-between"
                  alignItems={{ sm: "center" }}
                >
                  <Stack
                    direction="row"
                    spacing={1.5}
                    alignItems="flex-start"
                    sx={{ minWidth: 0, flex: 1 }}
                  >
                    <Avatar
                      sx={{
                        width: 44,
                        height: 44,
                        flexShrink: 0,
                        bgcolor:
                          enrollment.kind === "member"
                            ? "primary.main"
                            : "grey.500",
                        fontSize: "0.95rem",
                        fontWeight: 700,
                      }}
                    >
                      {initials(
                        enrollment.person.firstName,
                        enrollment.person.lastName
                      )}
                    </Avatar>
                    <Stack spacing={0.5} sx={{ minWidth: 0 }}>
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        flexWrap="wrap"
                        useFlexGap
                      >
                        <Typography
                          fontWeight={700}
                          sx={{ wordBreak: "break-word" }}
                        >
                          {name}
                        </Typography>
                        <Chip
                          size="small"
                          label={
                            enrollment.kind === "member"
                              ? "Adhérent"
                              : "Extérieur"
                          }
                          color={
                            enrollment.kind === "member" ? "primary" : "default"
                          }
                          variant={
                            enrollment.kind === "member" ? "filled" : "outlined"
                          }
                        />
                      </Stack>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ wordBreak: "break-word" }}
                      >
                        {toFrenchPhoneMaskedDisplay(enrollment.person.phone)} ·{" "}
                        {enrollment.person.email}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {enrollment.selectAllSessions
                          ? "Tous les créneaux"
                          : `${enrollment.sessionIds.length} créneau${
                              enrollment.sessionIds.length === 1 ? "" : "x"
                            }`}
                      </Typography>
                    </Stack>
                  </Stack>
                  {canManage ? (
                    <Stack
                      direction="row"
                      spacing={1}
                      flexWrap="wrap"
                      useFlexGap
                      sx={{
                        width: { xs: "100%", sm: "auto" },
                        justifyContent: { xs: "stretch", sm: "flex-end" },
                      }}
                    >
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => openEdit(enrollment)}
                        sx={{ flex: { xs: "1 1 auto", sm: "0 0 auto" } }}
                      >
                        Modifier
                      </Button>
                      <Button
                        size="small"
                        color="inherit"
                        onClick={() => void cancelEnrollment(enrollment)}
                        sx={{ flex: { xs: "1 1 auto", sm: "0 0 auto" } }}
                      >
                        Désinscrire
                      </Button>
                    </Stack>
                  ) : null}
                </Stack>
              </SectionCard>
            );
          })}
        </Stack>
      )}

      <CampEnrollmentDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        stageId={stageId}
        sessions={sessions}
        enrollment={editing}
        onSaved={onChanged}
      />
    </Stack>
  );
}
