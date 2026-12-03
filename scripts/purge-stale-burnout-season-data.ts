#!/usr/bin/env ts-node

/**
 * Purge les reliquats de brûlage / matchs hors saison courante.
 *
 * 1. `--purge-players-stats` : supprime les champs saisonniers de brûlage sur
 *    tous les docs `players` (source de vérité = roster `championshipPlayers`).
 * 2. `--purge-leaked-matches` : sous les équipes `listedInFftt: true`, supprime
 *    les matchs dont `idEpreuve` n'est pas de la même génération que l'équipe.
 *
 * Usage :
 *   npx tsx scripts/purge-stale-burnout-season-data.ts --purge-players-stats
 *   npx tsx scripts/purge-stale-burnout-season-data.ts --purge-leaked-matches
 *   npx tsx scripts/purge-stale-burnout-season-data.ts --purge-players-stats --purge-leaked-matches --project sqyping-teamup --use-adc --apply
 */
import * as dotenv from "dotenv";
import * as fs from "node:fs";
import * as path from "node:path";
import { initializeApp, applicationDefault, getApps } from "firebase-admin/app";
import {
  FieldValue,
  getFirestore,
  type Firestore,
} from "firebase-admin/firestore";
import { SEASONAL_MATCH_STAT_KEYS } from "../src/lib/championship/roster-match-stats";
import { coerceEpreuveId } from "../src/lib/shared/epreuve-utils";
import { isSameEpreuveGeneration } from "../src/lib/shared/epreuve-generation";
import { deleteMatchesOutsideTeamEpreuveGeneration } from "../src/lib/shared/purge-stale-team-matches";

type ScriptArgs = {
  apply: boolean;
  projectId: string | null;
  useAdc: boolean;
  credentialsPath: string | null;
  purgePlayersStats: boolean;
  purgeLeakedMatches: boolean;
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
    purgePlayersStats: process.argv.includes("--purge-players-stats"),
    purgeLeakedMatches: process.argv.includes("--purge-leaked-matches"),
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

async function purgePlayersSeasonalStats(
  db: Firestore
): Promise<{ scanned: number; touched: number }> {
  const snap = await db.collection("players").get();
  let touched = 0;
  const batchSize = 400;
  let batch = db.batch();
  let ops = 0;

  for (const doc of snap.docs) {
    const data = doc.data() as Record<string, unknown>;
    const updates: Record<string, unknown> = {};
    for (const key of SEASONAL_MATCH_STAT_KEYS) {
      if (data[key] !== undefined) {
        updates[key] = FieldValue.delete();
      }
    }
    if (Object.keys(updates).length === 0) {
      continue;
    }
    touched += 1;
    if (dryRun) {
      continue;
    }
    batch.update(doc.ref, updates);
    ops += 1;
    if (ops >= batchSize) {
      await batch.commit();
      batch = db.batch();
      ops = 0;
    }
  }
  if (!dryRun && ops > 0) {
    await batch.commit();
  }
  return { scanned: snap.size, touched };
}

async function purgeLeakedMatches(
  db: Firestore
): Promise<{ teams: number; deleted: number }> {
  const teamsSnap = await db
    .collection("teams")
    .where("listedInFftt", "==", true)
    .get();
  let deleted = 0;
  for (const teamDoc of teamsSnap.docs) {
    const teamIdEpreuve = coerceEpreuveId(
      (teamDoc.data() as { idEpreuve?: number | string }).idEpreuve
    );
    if (teamIdEpreuve == null) {
      continue;
    }
    if (dryRun) {
      const matchesSnap = await teamDoc.ref.collection("matches").get();
      for (const matchDoc of matchesSnap.docs) {
        const matchId = coerceEpreuveId(
          (matchDoc.data() as { idEpreuve?: number | string }).idEpreuve
        );
        if (
          matchId != null &&
          !isSameEpreuveGeneration(teamIdEpreuve, matchId)
        ) {
          deleted += 1;
        }
      }
      continue;
    }
    deleted += await deleteMatchesOutsideTeamEpreuveGeneration(
      db,
      teamDoc.id,
      teamIdEpreuve
    );
  }
  return { teams: teamsSnap.size, deleted };
}

async function main(): Promise<void> {
  if (!args.purgePlayersStats && !args.purgeLeakedMatches) {
    throw new Error(
      "Préciser au moins --purge-players-stats et/ou --purge-leaked-matches"
    );
  }

  const projectId = resolveProjectId();
  initFirebase(projectId);
  const db = getFirestore();

  console.log(
    JSON.stringify(
      {
        projectId,
        dryRun,
        purgePlayersStats: args.purgePlayersStats,
        purgeLeakedMatches: args.purgeLeakedMatches,
      },
      null,
      2
    )
  );

  if (args.purgePlayersStats) {
    const result = await purgePlayersSeasonalStats(db);
    console.log(
      dryRun
        ? `[dry-run] players stats à purger: ${result.touched}/${result.scanned}`
        : `players stats purgées: ${result.touched}/${result.scanned}`
    );
  }

  if (args.purgeLeakedMatches) {
    const result = await purgeLeakedMatches(db);
    console.log(
      dryRun
        ? `[dry-run] matchs hors génération sous ${result.teams} équipes listed: ${result.deleted}`
        : `matchs hors génération purgés sous ${result.teams} équipes listed: ${result.deleted}`
    );
  }

  if (dryRun) {
    console.log("Dry-run seulement. Relancer avec --apply pour écrire.");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
