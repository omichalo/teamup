import { Suspense } from "react";
import { Container } from "@mui/material";
import { AuthGuard } from "@/components/AuthGuard";
import { CampsListClient } from "@/components/camps/CampsListClient";
import { CAMP_VIEWER_ROLES } from "@/lib/camps/access";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Stages");

export default function ClubStagesPage() {
  return (
    <AuthGuard
      allowedRoles={[...CAMP_VIEWER_ROLES]}
      redirectWhenUnauthorized="/joueur"
    >
      <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
        <Suspense>
          <CampsListClient />
        </Suspense>
      </Container>
    </AuthGuard>
  );
}
