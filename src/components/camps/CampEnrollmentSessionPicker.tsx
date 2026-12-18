"use client";

import {
  Box,
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  Radio,
  RadioGroup,
  Stack,
  Checkbox,
  Typography,
} from "@mui/material";
import { formatCampDateLabel, formatSessionTimeRange } from "@/lib/camps/format";
import type { CampSession } from "@/lib/camps/types";

type Props = {
  sessions: CampSession[];
  selectAllSessions: boolean;
  sessionIds: string[];
  error?: string | null;
  onSelectAllChange: (selectAll: boolean) => void;
  onToggleSession: (sessionId: string) => void;
};

export function CampEnrollmentSessionPicker({
  sessions,
  selectAllSessions,
  sessionIds,
  error = null,
  onSelectAllChange,
  onToggleSession,
}: Props) {
  return (
    <FormControl error={Boolean(error)} component="fieldset" variant="standard" fullWidth>
      <FormLabel component="legend" sx={{ mb: 1, fontWeight: 700, color: "primary.main" }}>
        Créneaux
      </FormLabel>
      <RadioGroup
        value={selectAllSessions ? "all" : "custom"}
        onChange={(_e, value) => onSelectAllChange(value === "all")}
      >
        <FormControlLabel
          value="all"
          control={<Radio />}
          label={`Tous les créneaux (${sessions.length})`}
          sx={{ minHeight: 44 }}
        />
        <FormControlLabel
          value="custom"
          control={<Radio />}
          label="Créneaux au choix"
          sx={{ minHeight: 44 }}
        />
      </RadioGroup>

      {!selectAllSessions ? (
        <Box
          sx={{
            mt: 1.25,
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            bgcolor: "rgba(40, 48, 109, 0.02)",
            px: { xs: 1, sm: 1.5 },
            py: 1,
            maxHeight: { xs: 240, sm: 280 },
            overflow: "auto",
          }}
        >
          <Typography variant="body2" color="text.secondary" sx={{ mb: 0.75, px: 0.5 }}>
            Cochez au moins une séance
          </Typography>
          <Stack spacing={0}>
            {sessions.map((session) => (
              <FormControlLabel
                key={session.id}
                control={
                  <Checkbox
                    checked={sessionIds.includes(session.id)}
                    onChange={() => onToggleSession(session.id)}
                  />
                }
                label={`${formatCampDateLabel(session.date)} · ${formatSessionTimeRange(
                  session.startMinutes,
                  session.endMinutes
                )}${session.label ? ` · ${session.label}` : ""}`}
                sx={{
                  alignItems: "flex-start",
                  mx: 0,
                  py: 0.5,
                  minHeight: 48,
                  "& .MuiFormControlLabel-label": {
                    pt: 1,
                    wordBreak: "break-word",
                  },
                }}
              />
            ))}
          </Stack>
        </Box>
      ) : null}

      {error ? <FormHelperText>{error}</FormHelperText> : null}
    </FormControl>
  );
}
