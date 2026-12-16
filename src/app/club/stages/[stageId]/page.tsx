import { Suspense } from "react";
import { Container } from "@mui/material";
import { AuthGuard } from "@/components/AuthGuard";
import { CampDetailClient } from "@/components/camps/CampDetailClient";
import { CAMP_VIEWER_ROLES } from "@/lib/camps/access";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Stage");

type Props = { params: Promise<{ stageId: string }> };

export default async function ClubStageDetailPage({ params }: Props) {
  const { stageId } = await params;
  return (
    <AuthGuard
      allowedRoles={[...CAMP_VIEWER_ROLES]}
      redirectWhenUnauthorized="/joueur"
    >
      <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
        <Suspense>
          <CampDetailClient stageId={stageId} />
        </Suspense>
      </Container>
    </AuthGuard>
  );
}
