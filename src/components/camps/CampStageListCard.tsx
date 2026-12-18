"use client";

import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ChevronRight from "@mui/icons-material/ChevronRight";
import EventOutlined from "@mui/icons-material/EventOutlined";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import ScheduleOutlined from "@mui/icons-material/ScheduleOutlined";
import { SectionCard } from "@/components/ui";
import { formatCampDateLabel } from "@/lib/camps/format";
import type { CampStageListItem } from "@/lib/camps/types";
import { CampStatusChip } from "./CampStatusChip";

type Props = {
  stage: CampStageListItem;
};

function statusAccent(status: CampStageListItem["status"]): string {
  if (status === "open") return "success.main";
  if (status === "draft") return "warning.main";
  return "divider";
}

export function CampStageListCard({ stage }: Props) {
  const href = `/club/stages/${stage.id}`;

  return (
    <SectionCard
      padding="compact"
      sx={{
        position: "relative",
        overflow: "hidden",
        "&:hover": {
          borderColor: "primary.main",
          boxShadow: (theme) => `0 0 0 1px ${theme.palette.primary.main}22`,
        },
        "&::before": {
          content: '""',
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 4,
          bgcolor: statusAccent(stage.status),
        },
      }}
      contentSx={{ pl: { xs: 2.5, sm: 3 } }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={{ xs: 1.75, sm: 2 }}
        alignItems={{ sm: "center" }}
        justifyContent="space-between"
      >
        <Stack spacing={1} sx={{ minWidth: 0, flex: 1 }}>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            flexWrap="wrap"
            useFlexGap
          >
            <Typography
              variant="h6"
              component="h2"
              sx={{
                color: "primary.main",
                lineHeight: 1.3,
                wordBreak: "break-word",
              }}
            >
              {stage.title}
            </Typography>
            <CampStatusChip status={stage.status} />
          </Stack>

          <Stack
            direction="row"
            spacing={1}
            flexWrap="wrap"
            useFlexGap
            sx={{ color: "text.secondary" }}
          >
            <Chip
              size="small"
              variant="outlined"
              icon={<EventOutlined sx={{ fontSize: 16 }} />}
              label={`${formatCampDateLabel(stage.startDate)} → ${formatCampDateLabel(stage.endDate)}`}
              sx={{ bgcolor: "background.paper" }}
            />
            <Chip
              size="small"
              variant="outlined"
              icon={<ScheduleOutlined sx={{ fontSize: 16 }} />}
              label={`${stage.sessionCount} créneau${stage.sessionCount === 1 ? "" : "x"}`}
              sx={{ bgcolor: "background.paper" }}
            />
            <Chip
              size="small"
              variant="outlined"
              icon={<GroupsOutlined sx={{ fontSize: 16 }} />}
              label={`${stage.enrollmentCount} inscrit${stage.enrollmentCount === 1 ? "" : "s"}`}
              sx={{ bgcolor: "background.paper" }}
            />
          </Stack>
        </Stack>

        <Box
          sx={{
            flexShrink: 0,
            alignSelf: { xs: "stretch", sm: "center" },
            "& > *": { width: { xs: "100%", sm: "auto" } },
          }}
        >
          <Button
            component={Link}
            href={href}
            variant="outlined"
            endIcon={<ChevronRight />}
          >
            Ouvrir
          </Button>
        </Box>
      </Stack>
    </SectionCard>
  );
}
