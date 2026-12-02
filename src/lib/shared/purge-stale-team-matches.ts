import type { Firestore } from "firebase-admin/firestore";
import { coerceEpreuveId } from "@/lib/shared/epreuve-utils";
import { isSameEpreuveGeneration } from "@/lib/shared/epreuve-generation";

/**
 * Sous une équipe listed, supprime les matchs dont `idEpreuve` n'appartient
 * pas à la même génération que l'équipe (fuite N-1 après réutilisation de teamId).
 */
export async function deleteMatchesOutsideTeamEpreuveGeneration(
  db: Firestore,
  teamId: string,
  teamIdEpreuve: number | string | null | undefined
): Promise<number> {
  const teamEpreuve = coerceEpreuveId(teamIdEpreuve);
  if (teamEpreuve == null) {
    return 0;
  }

  const snap = await db.collection("teams").doc(teamId).collection("matches").get();
  let deleted = 0;
  const batchSize = 400;
  let batch = db.batch();
  let ops = 0;

  for (const doc of snap.docs) {
    const matchIdEpreuve = coerceEpreuveId(
      (doc.data() as { idEpreuve?: number | string }).idEpreuve
    );
    if (matchIdEpreuve == null) {
      continue;
    }
    if (isSameEpreuveGeneration(teamEpreuve, matchIdEpreuve)) {
      continue;
    }
    batch.delete(doc.ref);
    ops += 1;
    deleted += 1;
    if (ops >= batchSize) {
      await batch.commit();
      batch = db.batch();
      ops = 0;
    }
  }
  if (ops > 0) {
    await batch.commit();
  }
  return deleted;
}
