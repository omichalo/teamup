#!/usr/bin/env tsx

/**
 * Seed synthétique Auth + Firestore, uniquement contre les émulateurs.
 *
 *   npm run emulators          # autre terminal
 *   npm run emulators:seed
 */
import * as dotenv from "dotenv";
import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { DEFAULT_FIREBASE_EMULATOR_HOSTS } from "../src/lib/firebase-emulator-config";
import {
  assertEmulatorSeedAllowed,
  resolveEmulatorSeedPassword,
  resolveEmulatorSeedProjectId,
  seedFirebaseEmulators,
} from "../src/lib/firebase-emulator-seed";
import { seedFirebaseEmulatorShop } from "../src/lib/firebase-emulator-seed-shop";

dotenv.config({ path: ".env.local" });
dotenv.config();

function ensureEmulatorHosts(): void {
  if (!process.env.FIREBASE_AUTH_EMULATOR_HOST?.trim()) {
    process.env.FIREBASE_AUTH_EMULATOR_HOST = DEFAULT_FIREBASE_EMULATOR_HOSTS.auth;
  }
  if (!process.env.FIRESTORE_EMULATOR_HOST?.trim()) {
    process.env.FIRESTORE_EMULATOR_HOST = DEFAULT_FIREBASE_EMULATOR_HOSTS.firestore;
  }
  if (!process.env.FIREBASE_STORAGE_EMULATOR_HOST?.trim()) {
    process.env.FIREBASE_STORAGE_EMULATOR_HOST =
      DEFAULT_FIREBASE_EMULATOR_HOSTS.storage;
  }
}

async function main(): Promise<void> {
  ensureEmulatorHosts();

  const projectId = resolveEmulatorSeedProjectId();
  assertEmulatorSeedAllowed(projectId);

  if (getApps().length === 0) {
    initializeApp({ projectId });
  }

  const db = getFirestore();
  const result = await seedFirebaseEmulators({
    auth: getAuth(),
    db,
    password: resolveEmulatorSeedPassword(),
  });
  await seedFirebaseEmulatorShop({ db });

  console.log(
    `Seed émulateur OK (${result.uids.length} comptes synthétiques + boutique, projet ${projectId}).`
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
