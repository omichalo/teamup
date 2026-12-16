"use client";

import {
  Chip,
  CircularProgress,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import type { CampMemberSearchHit } from "@/lib/camps/types";

type Props = {
  query: string;
  catalogLoading: boolean;
  hits: CampMemberSearchHit[];
  selectedMember: CampMemberSearchHit | null;
  onQueryChange: (value: string) => void;
  onSelect: (hit: CampMemberSearchHit) => void;
  onClear: () => void;
};

export function CampEnrollmentMemberSearch({
  query,
  catalogLoading,
  hits,
  selectedMember,
  onQueryChange,
  onSelect,
  onClear,
}: Props) {
  const queryReady = query.trim().length >= 2;
  const showResults = !selectedMember && queryReady && !catalogLoading;

  return (
    <Stack spacing={1.25}>
      {selectedMember ? (
        <Chip
          color="primary"
          label={selectedMember.displayName}
          onDelete={onClear}
          sx={{ alignSelf: "flex-start" }}
        />
      ) : (
        <TextField
          label="Rechercher un adhérent"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Nom ou prénom"
          fullWidth
          autoFocus
          disabled={catalogLoading}
          helperText={
            catalogLoading
              ? "Chargement des adhérents…"
              : queryReady
                ? undefined
                : "Saisissez au moins 2 caractères"
          }
          InputProps={{
            endAdornment: catalogLoading ? (
              <CircularProgress color="inherit" size={18} />
            ) : undefined,
          }}
        />
      )}
      {showResults && hits.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          Aucun adhérent trouvé
        </Typography>
      ) : null}
      {showResults && hits.length > 0 ? (
        <List
          dense
          sx={{
            maxHeight: 200,
            overflow: "auto",
            border: 1,
            borderColor: "divider",
            borderRadius: 1,
          }}
        >
          {hits.map((hit) => (
            <ListItemButton
              key={hit.registrationId}
              disabled={hit.alreadyEnrolled}
              onClick={() => onSelect(hit)}
            >
              <ListItemText
                primary={hit.displayName}
                secondary={
                  hit.alreadyEnrolled ? "Déjà inscrit à ce stage" : undefined
                }
              />
            </ListItemButton>
          ))}
        </List>
      ) : null}
    </Stack>
  );
}
