"use client";

import { Alert, Stack, Typography } from "@mui/material";
import type { RegistrationLicenseUsageSummary } from "@/lib/club-registration/license-lookup";
import { registrationStatusLabel } from "@/lib/club-registration/registration-status";

type Props = {
  blockingCount: number;
  warningCount: number;
  blocking?: RegistrationLicenseUsageSummary["blocking"];
  warnings?: RegistrationLicenseUsageSummary["warnings"];
};

function ConflictList({
  title,
  conflicts,
  severity,
}: {
  title: string;
  conflicts: NonNullable<RegistrationLicenseUsageSummary["blocking"]>;
  severity: "error" | "warning";
}) {
  if (conflicts.length === 0) return null;
  return (
    <Alert severity={severity}>
      <Stack spacing={0.75}>
        <Typography variant="body2" fontWeight={600}>
          {title}
        </Typography>
        <Stack component="ul" spacing={0.5} sx={{ m: 0, pl: 2.25 }}>
          {conflicts.map((conflict) => (
            <Typography key={conflict.id} component="li" variant="body2">
              {conflict.displayName} — {registrationStatusLabel(conflict.status)}{" "}
              (dossier {conflict.id})
            </Typography>
          ))}
        </Stack>
      </Stack>
    </Alert>
  );
}

export function FfttLicenseConflictAlert({
  blockingCount,
  warningCount,
  blocking,
  warnings,
}: Props) {
  if (blockingCount <= 0 && warningCount <= 0) return null;

  const blockingDetails = blocking ?? [];
  const warningDetails = warnings ?? [];

  return (
    <Stack spacing={1}>
      {blockingDetails.length > 0 ? (
        <ConflictList
          title="Cette licence est déjà utilisée sur un autre dossier (hors refus). Vous ne pourrez pas envoyer ce dossier tant que le conflit n'est pas levé."
          conflicts={blockingDetails}
          severity="error"
        />
      ) : blockingCount > 0 ? (
        <Alert severity="error">
          Cette licence est déjà utilisée sur un autre dossier. Vous ne pourrez pas
          envoyer celui-ci tant que le secrétariat n&apos;a pas levé le conflit.
        </Alert>
      ) : null}
      {warningDetails.length > 0 ? (
        <ConflictList
          title="Cette licence apparaît aussi sur un autre dossier."
          conflicts={warningDetails}
          severity="warning"
        />
      ) : warningCount > 0 ? (
        <Alert severity="warning">
          Cette licence apparaît aussi sur un autre dossier.
        </Alert>
      ) : null}
    </Stack>
  );
}
