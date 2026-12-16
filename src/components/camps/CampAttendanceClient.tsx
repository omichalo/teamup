"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import ArrowBack from "@mui/icons-material/ArrowBack";
import { PageHeader } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import {
  formatCampDateLong,
  formatSessionTimeRange,
} from "@/lib/camps/format";
import type { CampRosterPerson, CampSession, CampStage } from "@/lib/camps/types";
import {
  deleteCampMark,
  fetchCampRoster,
  putCampMark,
} from "./camp-api";
import { CampPlayerCard } from "./CampPlayerCard";

export function CampAttendanceClient() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("sessionId") ?? "";
  const { isCoach, isSecretary } = useAuth();
  // isCoach inclut aussi ADMIN
  const canMark = isCoach || isSecretary;

  const [stage, setStage] = useState<CampStage | null>(null);
  const [session, setSession] = useState<CampSession | null>(null);
  const [people, setPeople] = useState<CampRosterPerson[]>([]);
  const [filter, setFilter] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
          <Button
            component={Link}
            href={`/club/stages/${stage.id}`}
            startIcon={<ArrowBack />}
          >
            Fiche stage
          </Button>
        }
      />

      {error ? <Alert severity="error">{error}</Alert> : null}

      {!canMark ? (
        <Alert severity="info">
          Lecture seule : vous pouvez consulter l&apos;effectif, sans modifier le
          pointage.
        </Alert>
      ) : null}

      <Typography color="text.secondary">
        {presentCount} présent{presentCount === 1 ? "" : "s"} sur {people.length}
      </Typography>

      <TextField
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filtrer la liste…"
        fullWidth
        inputProps={{ "aria-label": "Filtrer les inscrits" }}
      />

      {visible.length === 0 ? (
        <Alert severity="info">
          {people.length === 0
            ? "Aucun participant inscrit à ce créneau."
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
    </Stack>
  );
}
