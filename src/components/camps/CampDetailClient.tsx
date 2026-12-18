"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
} from "@mui/material";
import ArrowBack from "@mui/icons-material/ArrowBack";
import { PageHeader, SectionCard, TabPanel } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import {
  CAMP_STAGE_STATUS_LABELS,
  type CampStageStatus,
} from "@/lib/camps/constants";
import { formatCampDateLabel } from "@/lib/camps/format";
import type { CampEnrollment, CampSession, CampStage } from "@/lib/camps/types";
import {
  deleteCampStage,
  fetchCampStageDetail,
  patchCampStage,
} from "./camp-api";
import { CampSessionsPanel } from "./CampSessionsPanel";
import { CampEnrollmentsPanel } from "./CampEnrollmentsPanel";
import { CampStatusChip } from "./CampStatusChip";

type Props = { stageId: string };

export function CampDetailClient({ stageId }: Props) {
  const router = useRouter();
  const { isAdmin, isSecretary, isCoach } = useAuth();
  const canManageStage = isAdmin || isSecretary;
  // isCoach inclut aussi ADMIN
  const canEditEnrollments = isSecretary || isCoach;

  const [tab, setTab] = useState(0);
  const [stage, setStage] = useState<CampStage | null>(null);
  const [sessions, setSessions] = useState<CampSession[]>([]);
  const [enrollments, setEnrollments] = useState<CampEnrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCampStageDetail(stageId);
      setStage(data.stage);
      setSessions(data.sessions);
      setEnrollments(data.enrollments);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chargement impossible");
    } finally {
      setLoading(false);
    }
  }, [stageId]);

  useEffect(() => {
    void load();
  }, [load]);

  const saveInfo = async () => {
    if (!stage) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await patchCampStage(stageId, {
        title: stage.title,
        startDate: stage.startDate,
        endDate: stage.endDate,
        status: stage.status,
        notes: stage.notes,
      });
      setStage(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!stage) return;
    if (
      !window.confirm(
        `Supprimer le stage « ${stage.title} » et toutes ses données (créneaux, inscrits, pointages) ?`
      )
    ) {
      return;
    }
    try {
      await deleteCampStage(stageId);
      router.push("/club/stages");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suppression impossible");
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!stage) {
    return (
      <Stack spacing={2}>
        <Alert severity="error">{error ?? "Stage introuvable"}</Alert>
        <Button component={Link} href="/club/stages" startIcon={<ArrowBack />}>
          Retour aux stages
        </Button>
      </Stack>
    );
  }

  const activeEnrollments = enrollments.filter((e) => e.status === "active")
    .length;

  return (
    <Stack spacing={3}>
      <PageHeader
        eyebrow="Stages"
        title={stage.title}
        subtitle={
          canManageStage
            ? `${formatCampDateLabel(stage.startDate)} → ${formatCampDateLabel(stage.endDate)} · Ajustez les infos, les créneaux et les inscrits.`
            : canEditEnrollments
              ? `${formatCampDateLabel(stage.startDate)} → ${formatCampDateLabel(stage.endDate)} · Inscrivez les participants et pointez les présences.`
              : `${formatCampDateLabel(stage.startDate)} → ${formatCampDateLabel(stage.endDate)} · Consultez les créneaux et pointez les présences.`
        }
        actions={
          <Stack
            direction="row"
            spacing={1.25}
            alignItems="center"
            flexWrap="wrap"
            useFlexGap
            sx={{
              width: { xs: "100%", sm: "auto" },
              "& > .MuiButton-root": { flex: { xs: "1 1 auto", sm: "0 0 auto" } },
            }}
          >
            <CampStatusChip status={stage.status} />
            <Button component={Link} href="/club/stages" startIcon={<ArrowBack />}>
              Tous les stages
            </Button>
          </Stack>
        }
      />

      {error ? <Alert severity="error">{error}</Alert> : null}

      <Box
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 2.5,
          bgcolor: "background.paper",
          px: { xs: 0.5, sm: 1 },
        }}
      >
        <Tabs
          value={tab}
          onChange={(_e, value: number) => setTab(value)}
          variant="scrollable"
          allowScrollButtonsMobile
          aria-label="Sections du stage"
          sx={{
            minHeight: 48,
            "& .MuiTab-root": {
              minHeight: 48,
              textTransform: "none",
              fontWeight: 600,
            },
          }}
        >
          <Tab
            id="camp-detail-tab-0"
            aria-controls="camp-detail-tabpanel-0"
            label="Infos"
          />
          <Tab
            id="camp-detail-tab-1"
            aria-controls="camp-detail-tabpanel-1"
            label={`Créneaux (${sessions.length})`}
          />
          <Tab
            id="camp-detail-tab-2"
            aria-controls="camp-detail-tabpanel-2"
            label={`Inscrits (${activeEnrollments})`}
          />
        </Tabs>
      </Box>

      <TabPanel value={tab} index={0} baseId="camp-detail">
        <SectionCard title="Informations du stage" padding="compact">
          <Stack spacing={2.25}>
            <TextField
              label="Titre"
              value={stage.title}
              onChange={(e) => setStage({ ...stage, title: e.target.value })}
              disabled={!canManageStage}
              fullWidth
            />
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label="Date de début"
                type="date"
                value={stage.startDate}
                onChange={(e) =>
                  setStage({ ...stage, startDate: e.target.value })
                }
                disabled={!canManageStage}
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                label="Date de fin"
                type="date"
                value={stage.endDate}
                onChange={(e) =>
                  setStage({ ...stage, endDate: e.target.value })
                }
                disabled={!canManageStage}
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
            </Stack>
            <TextField
              select
              label="Statut"
              value={stage.status}
              onChange={(e) =>
                setStage({
                  ...stage,
                  status: e.target.value as CampStageStatus,
                })
              }
              disabled={!canManageStage}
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
            <TextField
              label="Notes"
              value={stage.notes}
              onChange={(e) => setStage({ ...stage, notes: e.target.value })}
              disabled={!canManageStage}
              fullWidth
              multiline
              minRows={3}
            />
            {canManageStage ? (
              <Stack
                direction={{ xs: "column-reverse", sm: "row" }}
                spacing={1.25}
                justifyContent="space-between"
                alignItems={{ xs: "stretch", sm: "center" }}
              >
                <Button color="inherit" onClick={() => void handleDelete()}>
                  Supprimer le stage
                </Button>
                <Button
                  variant="contained"
                  onClick={() => void saveInfo()}
                  disabled={saving}
                >
                  Enregistrer
                </Button>
              </Stack>
            ) : null}
          </Stack>
        </SectionCard>
      </TabPanel>

      <TabPanel value={tab} index={1} baseId="camp-detail">
        <CampSessionsPanel
          stageId={stageId}
          stageStartDate={stage.startDate}
          sessions={sessions}
          canManage={canManageStage}
          onChanged={load}
        />
      </TabPanel>

      <TabPanel value={tab} index={2} baseId="camp-detail">
        <CampEnrollmentsPanel
          stageId={stageId}
          sessions={sessions}
          enrollments={enrollments}
          canManage={canEditEnrollments}
          onChanged={load}
        />
      </TabPanel>
    </Stack>
  );
}
