#!/usr/bin/env tsx

/**
 * Crée ou met à jour les comptes de recette sur sqyping-teamup-dev.
 * Simulation par défaut. Écriture : --apply
 *
 *   npx tsx scripts/provision-staging-recette.ts
 *   npx tsx scripts/provision-staging-recette.ts --apply
 */
import * as dotenv from "dotenv";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import {
  STAGING_RECETTE_ACCOUNTS,
  assertStagingRecetteAllowed,
  provisionStagingRecetteAccounts,
  resolveStagingRecettePasswords,
  resolveStagingRecetteProjectId,
} from "../src/lib/staging-recette-accounts";

dotenv.config({ path: ".env.recette.local" });
dotenv.config({ path: ".env.local" });
dotenv.config();

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const useAdc = process.argv.includes("--use-adc");
  const projectId = resolveStagingRecetteProjectId();
  assertStagingRecetteAllowed(projectId);

  console.log(
    `Comptes recette (${STAGING_RECETTE_ACCOUNTS.length}) pour ${projectId}:`
  );
  for (const account of STAGING_RECETTE_ACCOUNTS) {
    console.log(`- ${account.email} (${account.role}) secret ${account.passwordEnv}`);
  }

  if (!apply) {
    console.log("Simulation : ajoutez --apply pour écrire sur staging.");
    return;
  }

  const passwords = resolveStagingRecettePasswords();

  if (getApps().length === 0) {
    if (useAdc) {
      initializeApp({
        credential: applicationDefault(),
        projectId,
      });
    } else {
      const path =
        process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
        process.env.GOOGLE_APPLICATION_CREDENTIALS;
      if (!path) {
        throw new Error(
          "FIREBASE_SERVICE_ACCOUNT_PATH, GOOGLE_APPLICATION_CREDENTIALS ou --use-adc requis"
        );
      }
      initializeApp({
        credential: cert(path),
        projectId,
      });
    }
  }

  const result = await provisionStagingRecetteAccounts({
    auth: getAuth(),
    db: getFirestore(),
    passwords,
  });
  console.log(`Provision recette OK (${result.uids.length} comptes, projet ${projectId}).`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
