"use client";

import {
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
    <FormControl error={Boolean(error)} component="fieldset" variant="standard">
      <FormLabel component="legend">Créneaux</FormLabel>
      <RadioGroup
        value={selectAllSessions ? "all" : "custom"}
        onChange={(_e, value) => onSelectAllChange(value === "all")}
      >
        <FormControlLabel
          value="all"
          control={<Radio />}
          label={`Tous les créneaux (${sessions.length})`}
        />
        <FormControlLabel
          value="custom"
          control={<Radio />}
          label="Créneaux au choix"
        />
      </RadioGroup>

      {!selectAllSessions ? (
        <Stack spacing={0.25} sx={{ mt: 1, ml: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
            Cochez au moins une séance
          </Typography>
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
            />
          ))}
        </Stack>
      ) : null}

      {error ? <FormHelperText>{error}</FormHelperText> : null}
    </FormControl>
  );
}
