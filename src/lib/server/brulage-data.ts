import type { Firestore } from "firebase-admin/firestore";
import type { BurnRecord, Player } from "@/types";

function toDate(value: unknown): Date {
  if (value instanceof Date) {
    return value;
  }
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate();
  }
  return new Date(0);
}

function mapPlayer(id: string, data: Record<string, unknown>): Player {
  return {
    ...(data as Omit<Player, "id" | "createdAt" | "updatedAt">),
    id,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapBurnRecord(id: string, data: Record<string, unknown>): BurnRecord {
  return {
    id,
    playerId: typeof data.playerId === "string" ? data.playerId : "",
    teamNumber: typeof data.teamNumber === "number" ? data.teamNumber : 0,
    journee: typeof data.journee === "number" ? data.journee : 0,
    phase: typeof data.phase === "string" ? data.phase : "",
    matchId: typeof data.matchId === "string" ? data.matchId : "",
    createdAt: toDate(data.createdAt),
  };
}

/** Charge joueurs et brûlages via l'Admin SDK (la validation serveur n'a pas de session Firebase client). */
export async function loadBrulageValidationData(db: Firestore): Promise<{
  players: Player[];
  burnRecords: BurnRecord[];
}> {
  const [playersSnap, burnsSnap] = await Promise.all([
    db.collection("players").get(),
    db.collection("burnRecords").get(),
  ]);

  return {
    players: playersSnap.docs.map((doc) =>
      mapPlayer(doc.id, doc.data() as Record<string, unknown>)
    ),
    burnRecords: burnsSnap.docs.map((doc) =>
      mapBurnRecord(doc.id, doc.data() as Record<string, unknown>)
    ),
  };
}
