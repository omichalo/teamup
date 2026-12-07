import { Suspense } from "react";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import { AuthGuard } from "@/components/AuthGuard";
import { ExpensesManageClient } from "@/components/expenses/ExpensesManageClient";
import { EXPENSE_MANAGER_ROLES } from "@/lib/expenses/access";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Notes de frais — gestion");

function GestionFallback() {
  return (
    <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
      <CircularProgress aria-label="Chargement" />
    </Box>
  );
}

export default function NotesDeFraisGestionPage() {
  return (
    <AuthGuard
      allowedRoles={[...EXPENSE_MANAGER_ROLES]}
      redirectWhenUnauthorized="/club/notes-de-frais"
    >
      <Suspense fallback={<GestionFallback />}>
        <ExpensesManageClient />
      </Suspense>
    </AuthGuard>
  );
}
