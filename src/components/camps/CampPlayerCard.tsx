"use client";

import { Box, Button, Chip, Stack, Typography } from "@mui/material";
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
        alignItems: "center",
        gap: 1.5,
        p: 1.5,
        border: 1,
        borderColor: person.present ? "success.main" : "divider",
        bgcolor: person.present ? "success.light" : "background.paper",
        borderRadius: 2,
        minHeight: 72,
      }}
    >
      <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          variant="h6"
          component="p"
          sx={{ fontSize: "1.15rem", lineHeight: 1.2 }}
        >
          {person.displayName}
          {person.age != null ? (
            <Typography
              component="span"
              color="text.secondary"
              sx={{ ml: 1, fontSize: "0.95rem" }}
            >
              {" "}
              {person.age} ans
            </Typography>
          ) : null}
        </Typography>
        <Chip
          size="small"
          label={person.kind === "member" ? "Adhérent" : "Extérieur"}
          sx={{ alignSelf: "flex-start" }}
        />
      </Stack>
      <Button
        variant={person.present ? "contained" : "outlined"}
        color={person.present ? "success" : "primary"}
        onClick={onToggle}
        disabled={busy || disabled}
        sx={{ minHeight: 56, minWidth: 120, fontWeight: 700 }}
      >
        {person.present ? "Présent" : "Pointer"}
      </Button>
    </Box>
  );
}
