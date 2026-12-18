"use client";

import {
  Chip,
  CircularProgress,
  InputAdornment,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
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
          sx={{ alignSelf: "flex-start", fontWeight: 600 }}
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
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" color="action" />
              </InputAdornment>
            ),
            endAdornment: catalogLoading ? (
              <InputAdornment position="end">
                <CircularProgress color="inherit" size={18} />
              </InputAdornment>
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
            maxHeight: { xs: 220, sm: 240 },
            overflow: "auto",
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            bgcolor: "background.paper",
            py: 0.5,
          }}
        >
          {hits.map((hit) => (
            <ListItemButton
              key={hit.registrationId}
              disabled={hit.alreadyEnrolled}
              onClick={() => onSelect(hit)}
              sx={{
                minHeight: 48,
                borderRadius: 1.5,
                mx: 0.5,
              }}
            >
              <ListItemText
                primary={hit.displayName}
                secondary={
                  hit.alreadyEnrolled ? "Déjà inscrit à ce stage" : undefined
                }
                primaryTypographyProps={{
                  fontWeight: 600,
                  sx: { wordBreak: "break-word" },
                }}
              />
            </ListItemButton>
          ))}
        </List>
      ) : null}
    </Stack>
  );
}
