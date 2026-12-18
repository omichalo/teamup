"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  InputAdornment,
  LinearProgress,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Add from "@mui/icons-material/Add";
import ArrowBack from "@mui/icons-material/ArrowBack";
import SearchIcon from "@mui/icons-material/Search";
import { PageHeader, SectionCard } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import {
  formatCampDateLong,
  formatSessionTimeRange,
} from "@/lib/camps/format";
import type {
  CampRosterPerson,
  CampSession,
  CampStage,
} from "@/lib/camps/types";
import {
  deleteCampMark,
  fetchCampRoster,
  putCampMark,
} from "./camp-api";
import { CampEnrollmentDialog } from "./CampEnrollmentDialog";
import { CampPlayerCard } from "./CampPlayerCard";

export function CampAttendanceClient() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("sessionId") ?? "";
  const { isCoach, isSecretary } = useAuth();
  // isCoach inclut aussi ADMIN
  const canMark = isCoach || isSecretary;
  const canEditEnrollments = isSecretary || isCoach;

  const [stage, setStage] = useState<CampStage | null>(null);
  const [session, setSession] = useState<CampSession | null>(null);
  const [sessions, setSessions] = useState<CampSession[]>([]);
  const [people, setPeople] = useState<CampRosterPerson[]>([]);
  const [filter, setFilter] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enrollOpen, setEnrollOpen] = useState(false);

  const load = useCallback(async () => {
    if (!sessionId) {
      setLoading(false);
      setError("Créneau manquant");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCampRoster(sessionId);
      setStage(data.stage);
      setSession(data.session);
      setSessions(data.sessions);
      setPeople(data.people);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chargement impossible");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    if (!needle) return people;
    return people.filter((p) => p.displayName.toLowerCase().includes(needle));
  }, [people, filter]);

  const presentCount = people.filter((p) => p.present).length;
  const progress =
    people.length === 0 ? 0 : Math.round((presentCount / people.length) * 100);

  const toggle = async (person: CampRosterPerson) => {
    if (!canMark || !sessionId) return;
    setBusyKey(person.enrollmentId);
    setError(null);
    try {
      if (person.present) {
        await deleteCampMark(sessionId, person.enrollmentId);
      } else {
        await putCampMark(sessionId, person.enrollmentId);
      }
      setPeople((prev) =>
        prev.map((p) =>
          p.enrollmentId === person.enrollmentId
            ? { ...p, present: !p.present }
            : p
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pointage impossible");
    } finally {
      setBusyKey(null);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!session || !stage) {
    return (
      <Stack spacing={2}>
        <Alert severity="error">{error ?? "Séance introuvable"}</Alert>
        <Button component={Link} href="/club/stages" startIcon={<ArrowBack />}>
          Retour aux stages
        </Button>
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <PageHeader
        eyebrow="Pointage stage"
        title={stage.title}
        subtitle={`${formatCampDateLong(session.date)} · ${formatSessionTimeRange(
          session.startMinutes,
          session.endMinutes
        )}${session.label ? ` · ${session.label}` : ""}`}
        actions={
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.25}
            sx={{
              width: { xs: "100%", sm: "auto" },
              "& > *": { width: { xs: "100%", sm: "auto" } },
            }}
          >
            {canEditEnrollments ? (
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={() => setEnrollOpen(true)}
                disabled={sessions.length === 0}
              >
                Ajouter un participant
              </Button>
            ) : null}
            <Button
              component={Link}
              href={`/club/stages/${stage.id}`}
              startIcon={<ArrowBack />}
            >
              Fiche stage
            </Button>
          </Stack>
        }
      />

      {error ? <Alert severity="error">{error}</Alert> : null}

      {!canMark ? (
        <Alert severity="info">
          Lecture seule : vous pouvez consulter l&apos;effectif, sans modifier le
          pointage.
        </Alert>
      ) : null}

      <SectionCard padding="compact">
        <Stack spacing={1.25}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="baseline"
            spacing={1}
          >
            <Typography fontWeight={700} color="primary.main">
              Présences
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {presentCount} présent{presentCount === 1 ? "" : "s"} sur{" "}
              {people.length}
            </Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={progress}
            aria-label="Progression du pointage"
            sx={{
              height: 10,
              borderRadius: 999,
              bgcolor: "rgba(40, 48, 109, 0.08)",
              "& .MuiLinearProgress-bar": {
                borderRadius: 999,
                background: (theme) => theme.palette.success.main,
              },
            }}
          />
        </Stack>
      </SectionCard>

      <TextField
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filtrer la liste…"
        fullWidth
        inputProps={{ "aria-label": "Filtrer les inscrits" }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" color="action" />
            </InputAdornment>
          ),
        }}
        sx={{ maxWidth: { md: 480 } }}
      />

      {visible.length === 0 ? (
        <Alert severity="info">
          {people.length === 0
            ? canEditEnrollments
              ? "Aucun participant inscrit à ce créneau. Ajoutez-en un pour pouvoir pointer."
              : "Aucun participant inscrit à ce créneau."
            : "Aucun résultat pour ce filtre."}
        </Alert>
      ) : (
        <Stack spacing={1.25}>
          {visible.map((person) => (
            <CampPlayerCard
              key={person.enrollmentId}
              person={person}
              busy={busyKey === person.enrollmentId}
              disabled={!canMark}
              onToggle={() => void toggle(person)}
            />
          ))}
        </Stack>
      )}

      {canEditEnrollments ? (
        <CampEnrollmentDialog
          open={enrollOpen}
          onClose={() => setEnrollOpen(false)}
          stageId={stage.id}
          sessions={sessions}
          initialSelectAllSessions={false}
          initialSessionIds={[session.id]}
          onSaved={load}
        />
      ) : null}
    </Stack>
  );
}
