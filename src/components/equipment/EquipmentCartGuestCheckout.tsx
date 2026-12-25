"use client";

import Link from "next/link";
import { Alert, Button, Stack } from "@mui/material";

export function EquipmentCartGuestCheckout() {
  return (
    <Stack spacing={1.5}>
      <Alert severity="info">
        Connectez-vous pour passer commande. Votre panier reste disponible.
      </Alert>
      <Button
        component={Link}
        href="/login?next=%2Fclub%2Fmateriel%2Fcommande"
        variant="contained"
        sx={{ minHeight: 48, width: "100%" }}
      >
        Se connecter pour commander
      </Button>
    </Stack>
  );
}
