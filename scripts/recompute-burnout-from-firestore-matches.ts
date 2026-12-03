#!/usr/bin/env ts-node

/**
 * Recalcule le brûlage roster depuis les matchs déjà stockés sous teams/{id}/matches
 * (partition Paris/France + filtre génération courante), sans rappel FFTT.
 *
 * Usage :
 *   npx tsx scripts/recompute-burnout-from-firestore-matches.ts --project sqyping-teamup --use-adc
 *   npx tsx scripts/recompute-burnout-from-firestore-matches.ts --project sqyping-teamup --use-adc --apply
 */
import * as dotenv from "dotenv";
import * as fs from "node:fs";
import * as path from "node:path";
import { initializeApp, applicationDefault, getApps } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { TeamMatchesSyncService } from "../src/lib/shared/team-matches-sync";
import type { MatchData } from "../src/lib/shared/team-matches-sync-types";
import { coerceEpreuveId } from "../src/lib/shared/epreuve-utils";

type ScriptArgs = {
  apply: boolean;
  projectId: string | null;
  useAdc: boolean;
  credentialsPath: string | null;
};

function readArgValue(flag: string): string | null {
  const index = process.argv.indexOf(flag);
  if (index === -1) {
    return null;
  }
  const value = process.argv[index + 1];
  if (!value || value.startsWith("--")) {
    throw new Error(`Valeur manquante pour ${flag}`);
  }
  return value;
}

function parseArgs(): ScriptArgs {
  return {
    apply: process.argv.includes("--apply"),
    projectId: readArgValue("--project"),
    useAdc: process.argv.includes("--use-adc"),
    credentialsPath: readArgValue("--credentials"),
  };
}

const args = parseArgs();
const dryRun = !args.apply;

dotenv.config({ path: path.join(__dirname, "..", ".env.local") });
dotenv.config({ path: path.join(__dirname, "..", ".env") });

function resolveProjectId(): string {
  return (
    args.projectId?.trim() ||
    process.env.FB_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    "sqyping-teamup-dev"
  );
}

function initFirebase(projectId: string): void {
  if (getApps().length > 0) {
    return;
  }

  if (args.credentialsPath) {
    const credentialsPath = path.resolve(args.credentialsPath);
    if (!fs.existsSync(credentialsPath)) {
      throw new Error(`Fichier credentials introuvable : ${credentialsPath}`);
    }
    process.env.GOOGLE_APPLICATION_CREDENTIALS = credentialsPath;
    initializeApp({ credential: applicationDefault(), projectId });
    return;
  }

  if (args.useAdc) {
    delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
    initializeApp({ credential: applicationDefault(), projectId });
    return;
  }

  const envCredentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (!envCredentialsPath) {
    throw new Error(
      "Credentials Firebase non configurés.\n" +
        "Staging : .env.local (GOOGLE_APPLICATION_CREDENTIALS).\n" +
        "Production : --project sqyping-teamup --use-adc"
    );
  }

  initializeApp({
    credential: applicationDefault(),
    projectId,
  });
}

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
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return new Date(0);
}

function firestoreMatchToMatchData(
  teamId: string,
  team: Record<string, unknown>,
  matchId: string,
  data: Record<string, unknown>
): MatchData {
  const teamNumberRaw = data.teamNumber ?? team.teamNumber;
  const teamNumber =
    typeof teamNumberRaw === "number"
      ? teamNumberRaw
      : Number(teamNumberRaw ?? 0);
  const idEpreuve =
    coerceEpreuveId(
      (data.idEpreuve as number | string | null | undefined) ??
        (team.idEpreuve as number | string | null | undefined)
    ) ?? undefined;

  return {
    id: matchId,
    ffttId: String(data.ffttId ?? matchId),
    teamNumber: Number.isFinite(teamNumber) ? teamNumber : 0,
    opponent: String(data.opponent ?? ""),
    opponentClub: String(data.opponentClub ?? ""),
    date: toDate(data.date),
    location: String(data.location ?? ""),
    isHome: data.isHome === true,
    isExempt: data.isExempt === true,
    isForfeit: data.isForfeit === true,
    phase: String(data.phase ?? "aller"),
    journee: typeof data.journee === "number" ? data.journee : 0,
    isFemale: data.isFemale === true || team.isFemale === true,
    division: String(data.division ?? team.division ?? ""),
    teamId,
    epreuve: String(data.epreuve ?? team.epreuve ?? team.libelleEpreuve ?? ""),
    idEpreuve,
    score: typeof data.score === "string" ? data.score : undefined,
    result: String(data.result ?? ""),
    rencontreId: String(data.rencontreId ?? ""),
    equipeIds: {
      equipe1: String(
        (data.equipeIds as { equipe1?: string } | undefined)?.equipe1 ?? ""
      ),
      equipe2: String(
        (data.equipeIds as { equipe2?: string } | undefined)?.equipe2 ?? ""
      ),
    },
    lienDetails: String(data.lienDetails ?? ""),
    resultatsIndividuels: data.resultatsIndividuels as MatchData["resultatsIndividuels"],
    joueursSQY: data.joueursSQY as MatchData["joueursSQY"],
    joueursAdversaires: data.joueursAdversaires as MatchData["joueursAdversaires"],
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

async function loadAllTeamMatches(db: Firestore): Promise<MatchData[]> {
  const teamsSnap = await db.collection("teams").get();
  const matches: MatchData[] = [];
  for (const teamDoc of teamsSnap.docs) {
    const team = teamDoc.data() as Record<string, unknown>;
    const matchesSnap = await teamDoc.ref.collection("matches").get();
    for (const matchDoc of matchesSnap.docs) {
      matches.push(
        firestoreMatchToMatchData(
          teamDoc.id,
          team,
          matchDoc.id,
          matchDoc.data() as Record<string, unknown>
        )
      );
    }
  }
  return matches;
}

async function main(): Promise<void> {
  const projectId = resolveProjectId();
  initFirebase(projectId);
  const db = getFirestore();

  console.log(JSON.stringify({ projectId, dryRun }, null, 2));

  const matches = await loadAllTeamMatches(db);
  console.log(`📥 ${matches.length} matchs chargés depuis Firestore`);

  if (dryRun) {
    const { partitionMatchesByChampionship } = await import(
      "../src/lib/shared/team-matches-burnout-partition"
    );
    const { equipes, paris } = partitionMatchesByChampionship(matches);
    console.log(
      JSON.stringify(
        {
          afterPartition: {
            france: equipes.length,
            paris: paris.length,
          },
          sampleLicences: {
            buiParis: paris.filter((m) =>
              m.joueursSQY?.some((p) => p.licence === "7894577")
            ).length,
            buiFrance: equipes.filter((m) =>
              m.joueursSQY?.some((p) => p.licence === "7894577")
            ).length,
            beaujardParis: paris.filter((m) =>
              m.joueursSQY?.some((p) => p.licence === "7828116")
            ).length,
            beaujardFrance: equipes.filter((m) =>
              m.joueursSQY?.some((p) => p.licence === "7828116")
            ).length,
          },
        },
        null,
        2
      )
    );
    console.log("Dry-run seulement. Relancer avec --apply pour réécrire le roster.");
    return;
  }

  const service = new TeamMatchesSyncService();
  const result = await service.updatePlayerParticipationFromMatches(matches, db);
  console.log(
    JSON.stringify(
      {
        updated: result.updated,
        errors: result.errors,
      },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
