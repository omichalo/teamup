"use client";

import { Alert } from "@mui/material";
import { useEquipmentReleaseState } from "./EquipmentReleaseModeProvider";

export function EquipmentReleaseNotice() {
  const { status, mode } = useEquipmentReleaseState();
  if (status === "loading" || mode === "open") return null;
  if (status === "ready" && mode === "preparation") {
    return <Alert severity="info" sx={{ mb: 2 }}>Aperçu de la boutique — commandes et paiements désactivés.</Alert>;
  }
  return <Alert severity="warning" sx={{ mb: 2 }}>Boutique temporairement indisponible.</Alert>;
}
