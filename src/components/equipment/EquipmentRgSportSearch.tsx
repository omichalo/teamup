"use client";

import { useState } from "react";
import { Button, List, ListItemButton, ListItemText, Stack, TextField } from "@mui/material";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import { fetchRgSportHint, searchRgSport } from "./equipment-api";
import type { RgSportProductHint } from "@/lib/equipment/rgsport-lookup";

export function EquipmentRgSportSearch({
  onPick,
}: {
  onPick: (hint: RgSportProductHint) => void;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Array<{ id: string; label: string }>>([]);
  const [error, setError] = useState<string | null>(null);

  return (
    <Stack spacing={1}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        <TextField
          label="Aide RG Sport"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Nom ou référence"
          fullWidth
        />
        <Button
          variant="outlined"
          onClick={async () => {
            setError(null);
            try {
              setResults(await searchRgSport(q));
            } catch (err) {
              setError(
                requestErrorMessage(err, "Recherche impossible") ??
                  "Recherche impossible"
              );
            }
          }}
        >
          Chercher
        </Button>
      </Stack>
      {error ? <ListItemText primary={error} /> : null}
      <List dense>
        {results.map((hit) => (
          <ListItemButton
            key={hit.id}
            onClick={async () => {
              const hint = await fetchRgSportHint(hit.id);
              onPick(hint);
            }}
          >
            <ListItemText primary={hit.label} secondary={`Réf. ${hit.id}`} />
          </ListItemButton>
        ))}
      </List>
    </Stack>
  );
}
