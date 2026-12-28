#!/usr/bin/env tsx

/**
 * Importe le catalogue club + stock initial (sans données personnelles).
 *
 *   npx tsx scripts/seed-equipment-catalog.ts
 *   npx tsx scripts/seed-equipment-catalog.ts --apply --project sqyping-teamup-dev --use-adc
 */
import * as dotenv from "dotenv";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { seedEquipmentCatalog } from "../src/lib/equipment/seed-catalog";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  const apply = process.argv.includes("--apply");
  const useAdc = process.argv.includes("--use-adc");
  const projectFlag = process.argv.indexOf("--project");
  const projectId =
    projectFlag >= 0 ? process.argv[projectFlag + 1] : process.env.FIREBASE_PROJECT_ID;

  if (!apply) {
    console.log("Simulation : ajoutez --apply pour écrire le catalogue.");
    return;
  }

  if (getApps().length === 0) {
    if (useAdc) {
      initializeApp({
        credential: applicationDefault(),
        ...(projectId ? { projectId } : {}),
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
        ...(projectId ? { projectId } : {}),
      });
    }
  }

  const result = await seedEquipmentCatalog(getFirestore(), "seed-script");
  console.log("Catalogue importé", result);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
