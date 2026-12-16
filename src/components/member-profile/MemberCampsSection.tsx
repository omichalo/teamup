"use client";

import { Box, Chip, Stack, Typography } from "@mui/material";
import SportsIcon from "@mui/icons-material/Sports";
import Link from "next/link";
import type { MemberProfileCampEnrollment } from "@/lib/member-profile/types";
import { MemberProfileSection } from "./MemberProfileSection";

type Props = {
  camps: MemberProfileCampEnrollment[];
  canOpenStage: boolean;
};

function sessionsSummary(item: MemberProfileCampEnrollment): string {
  if (item.selectAllSessions) {
    return item.sessions.length > 0
      ? `Tous les créneaux (${item.sessions.length})`
      : "Tous les créneaux";
  }
  if (item.sessions.length === 0) return "Aucun créneau";
  if (item.sessions.length === 1) {
    const session = item.sessions[0]!;
    return `${session.dateLabel} · ${session.timeLabel}`;
  }
  return `${item.sessions.length} créneaux au choix`;
}

export function MemberCampsSection({ camps, canOpenStage }: Props) {
  const activeCount = camps.filter((item) => item.status === "active").length;

  return (
    <MemberProfileSection
      title="Stages"
      subtitle={
        camps.length === 0
          ? "Aucune inscription"
          : `${activeCount} inscription${activeCount > 1 ? "s" : ""} active${activeCount > 1 ? "s" : ""}`
      }
      icon={SportsIcon}
    >
      {camps.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          Les stages auxquels cet adhérent est inscrit apparaîtront ici.
        </Typography>
      ) : (
        <Stack spacing={1}>
          {camps.map((item) => {
            const title = (
              <Typography
                variant="body2"
                fontWeight={700}
                color="primary.main"
                sx={{ wordBreak: "break-word" }}
              >
                {item.stageTitle}
              </Typography>
            );

            return (
              <Stack
                key={item.enrollmentId}
                spacing={0.75}
                sx={{
                  px: 1.25,
                  py: 1.1,
                  borderRadius: 2,
                  border: "1px solid",
                  borderColor: "divider",
                  bgcolor: "rgba(40, 48, 109, 0.02)",
                }}
              >
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="flex-start"
                  justifyContent="space-between"
                >
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    {canOpenStage ? (
                      <Box
                        component={Link}
                        href={`/club/stages/${encodeURIComponent(item.stageId)}`}
                        sx={{
                          textDecoration: "none",
                          "&:hover": { textDecoration: "underline" },
                        }}
                      >
                        {title}
                      </Box>
                    ) : (
                      title
                    )}
                    <Typography variant="caption" color="text.secondary">
                      {item.dateRangeLabel}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                    {item.status === "cancelled" ? (
                      <Chip size="small" label="Annulée" variant="outlined" />
                    ) : null}
                    <Chip
                      size="small"
                      label={item.stageStatusLabel}
                      color={item.stageStatus === "open" ? "primary" : "default"}
                      variant="outlined"
                    />
                  </Stack>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  {sessionsSummary(item)}
                </Typography>
                {!item.selectAllSessions && item.sessions.length > 1 ? (
                  <Stack spacing={0.25} sx={{ pl: 0.5 }}>
                    {item.sessions.map((session) => (
                      <Typography
                        key={session.sessionId}
                        variant="caption"
                        color="text.secondary"
                      >
                        {session.dateLabel} · {session.timeLabel}
                        {session.label ? ` · ${session.label}` : ""}
                      </Typography>
                    ))}
                  </Stack>
                ) : null}
              </Stack>
            );
          })}
        </Stack>
      )}
    </MemberProfileSection>
  );
}
