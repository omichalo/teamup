import { Suspense } from "react";
import { AuthGuard } from "@/components/AuthGuard";
import { ExpensesMyNotesClient } from "@/components/expenses/ExpensesMyNotesClient";
import { ALL_USER_ROLES } from "@/lib/auth/roles";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Mes notes de frais");

export default function NotesDeFraisPage() {
  return (
    <AuthGuard
      allowedRoles={[...ALL_USER_ROLES]}
      redirectWhenUnauthorized="/login"
    >
      <Suspense fallback={<p>Chargement…</p>}>
        <ExpensesMyNotesClient />
      </Suspense>
    </AuthGuard>
  );
}
