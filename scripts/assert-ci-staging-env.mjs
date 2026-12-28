#!/usr/bin/env node
/**
 * Empêche la CI staging de compiler avec la config Firebase / URL de production.
 * Les variables *_DEV et *_STAGING doivent être définies dans GitHub Actions.
 * Aucune de ces valeurs ne doit provenir d'un repli vers les variables prod.
 */

const REQUIRED = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
  "NEXT_PUBLIC_APP_URL",
  "APP_URL",
];

const STAGING_PROJECT_ID = "sqyping-teamup-dev";
const STAGING_PROJECT_NUMBER = "544871588374";
const STAGING_URL_MARKER = "sqyping-teamup-dev";

function fail(message) {
  console.error(`❌ CI staging: ${message}`);
  process.exit(1);
}

const missing = REQUIRED.filter((name) => !process.env[name]?.trim());
if (missing.length > 0) {
  fail(
    `variables manquantes (${missing.join(", ")}). ` +
      "Définir les variables GitHub *_DEV et *_STAGING — pas de repli prod."
  );
}

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID.trim();
if (projectId !== STAGING_PROJECT_ID) {
  fail(
    `NEXT_PUBLIC_FIREBASE_PROJECT_ID=${projectId} (attendu ${STAGING_PROJECT_ID}).`
  );
}

const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN.trim();
if (!authDomain.includes(STAGING_PROJECT_ID)) {
  fail(
    `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=${authDomain} (attendu le projet dev).`
  );
}

const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET.trim();
if (!storageBucket.includes(STAGING_PROJECT_ID)) {
  fail(
    `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=${storageBucket} (attendu le bucket dev).`
  );
}

const senderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID.trim();
if (senderId !== STAGING_PROJECT_NUMBER) {
  fail(
    `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=${senderId} (attendu ${STAGING_PROJECT_NUMBER}).`
  );
}

const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID.trim();
if (!appId.startsWith(`1:${STAGING_PROJECT_NUMBER}:`)) {
  fail(
    `NEXT_PUBLIC_FIREBASE_APP_ID=${appId} (attendu le projet ${STAGING_PROJECT_NUMBER}).`
  );
}

for (const name of ["NEXT_PUBLIC_APP_URL", "APP_URL"]) {
  const value = process.env[name].trim();
  if (value.includes("teamup.sqyping.fr") || !value.includes(STAGING_URL_MARKER)) {
    fail(`${name}=${value} (attendu l'URL staging sqyping-teamup-dev).`);
  }
}

console.log("✅ CI staging: projet sqyping-teamup-dev, pas de repli production.");
