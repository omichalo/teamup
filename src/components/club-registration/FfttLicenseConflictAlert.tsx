"use client";

import { Alert, Stack } from "@mui/material";

type Props = {
  blockingCount: number;
  warningCount: number;
};

export function FfttLicenseConflictAlert({ blockingCount, warningCount }: Props) {
  if (blockingCount <= 0 && warningCount <= 0) return null;

  return (
    <Stack spacing={1}>
      {blockingCount > 0 ? (
        <Alert severity="error">
          Cette licence est déjà utilisée sur un autre dossier. Vous ne pourrez pas
          envoyer celui-ci tant que le secrétariat n&apos;a pas levé le conflit.
        </Alert>
      ) : null}
      {warningCount > 0 ? (
        <Alert severity="warning">
          Cette licence apparaît aussi sur un autre dossier.
        </Alert>
      ) : null}
    </Stack>
  );
}
