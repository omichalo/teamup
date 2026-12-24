"use client";

import { Step, StepLabel, Stepper, useMediaQuery, useTheme } from "@mui/material";
import type { EquipmentOrderStatus } from "@/lib/equipment/types";

const STEPS = [
  ["submitted", "Commandée"],
  ["preparing", "En préparation"],
  ["ready", "À retirer"],
  ["delivered", "Remise"],
] as const;

export function EquipmentOrderProgress({
  status,
}: {
  status: EquipmentOrderStatus;
}) {
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down("sm"));
  if (status === "cancelled") return null;
  const current = STEPS.findIndex(([step]) => step === status);
  const activeStep = status === "delivered" ? STEPS.length : Math.max(0, current);

  return (
    <Stepper
      activeStep={activeStep}
      alternativeLabel={!compact}
      orientation={compact ? "vertical" : "horizontal"}
      aria-label="Suivi de la commande"
      sx={{
        px: { xs: 0, sm: 1 },
        "& .MuiStepLabel-label": { fontSize: { xs: "0.9rem", sm: "0.8rem" } },
      }}
    >
      {STEPS.map(([step, label]) => (
        <Step key={step}>
          <StepLabel>{label}</StepLabel>
        </Step>
      ))}
    </Stepper>
  );
}
