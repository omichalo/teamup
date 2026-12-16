import { Suspense } from "react";
import { Container } from "@mui/material";
import { AuthGuard } from "@/components/AuthGuard";
import { CampAttendanceClient } from "@/components/camps/CampAttendanceClient";
import { CAMP_VIEWER_ROLES } from "@/lib/camps/access";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Pointage stage");

export default function ClubCampSessionPage() {
  return (
    <AuthGuard
      allowedRoles={[...CAMP_VIEWER_ROLES]}
      redirectWhenUnauthorized="/joueur"
    >
      <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
        <Suspense>
          <CampAttendanceClient />
        </Suspense>
      </Container>
    </AuthGuard>
  );
}
