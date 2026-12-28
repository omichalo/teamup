import { connection } from "next/server";
import { ClubInscriptionPageClient } from "@/components/club-registration/ClubInscriptionPageClient";

export default async function ClubInscriptionPage() {
  await connection();
  return <ClubInscriptionPageClient />;
}
