"use client";

import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutline";
import RadioButtonUnchecked from "@mui/icons-material/RadioButtonUnchecked";
import type { CampRosterPerson } from "@/lib/camps/types";

type Props = {
  person: CampRosterPerson;
  busy: boolean;
  disabled?: boolean;
  onToggle: () => void;
};

export function CampPlayerCard({
  person,
  busy,
  disabled = false,
  onToggle,
}: Props) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        alignItems: { xs: "stretch", sm: "center" },
        gap: 1.5,
        p: { xs: 1.75, sm: 2 },
        border: 1.5,
        borderColor: person.present ? "success.main" : "divider",
        bgcolor: person.present
          ? "rgba(34, 139, 75, 0.10)"
          : "background.paper",
        borderRadius: 2.5,
        minHeight: 72,
        transition:
          "border-color 160ms ease-out, background-color 160ms ease-out, box-shadow 160ms ease-out",
        boxShadow: person.present
          ? "0 0 0 1px rgba(34, 139, 75, 0.18)"
          : "none",
      }}
    >
      <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          variant="h6"
          component="p"
          sx={{
            fontSize: { xs: "1.1rem", sm: "1.15rem" },
            lineHeight: 1.25,
            wordBreak: "break-word",
          }}
        >
          {person.displayName}
          {person.age != null ? (
            <Typography
              component="span"
              color="text.secondary"
              sx={{ ml: 1, fontSize: "0.95rem", fontWeight: 500 }}
            >
              {person.age} ans
            </Typography>
          ) : null}
        </Typography>
        <Chip
          size="small"
          label={person.kind === "member" ? "Adhérent" : "Extérieur"}
          color={person.kind === "member" ? "primary" : "default"}
          variant={person.kind === "member" ? "filled" : "outlined"}
          sx={{ alignSelf: "flex-start", fontWeight: 600 }}
        />
      </Stack>
      <Button
        variant={person.present ? "contained" : "outlined"}
        color={person.present ? "success" : "primary"}
        onClick={onToggle}
        disabled={busy || disabled}
        startIcon={
          person.present ? <CheckCircleOutline /> : <RadioButtonUnchecked />
        }
        sx={{
          minHeight: 52,
          minWidth: { xs: "100%", sm: 140 },
          fontWeight: 700,
          alignSelf: { xs: "stretch", sm: "center" },
        }}
      >
        {person.present ? "Présent" : "Pointer"}
      </Button>
    </Box>
  );
}
