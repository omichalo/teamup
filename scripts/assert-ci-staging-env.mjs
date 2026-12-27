#!/usr/bin/env node
/**
 * Empêche la CI staging de compiler avec la config Firebase / URL de production.
 * Les variables *_DEV et *_STAGING doivent être définies dans GitHub Actions.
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

const missing = REQUIRED.filter((name) => !process.env[name]?.trim());
if (missing.length > 0) {
  console.error(
    `❌ CI staging: variables manquantes (${missing.join(", ")}). ` +
      "Définir les variables GitHub *_DEV et *_STAGING — pas de repli prod."
  );
  process.exit(1);
}

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID.trim();
if (projectId !== "sqyping-teamup-dev") {
  console.error(
    `❌ CI staging: NEXT_PUBLIC_FIREBASE_PROJECT_ID=${projectId} (attendu sqyping-teamup-dev).`
  );
  process.exit(1);
}

const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN.trim();
if (!authDomain.includes("sqyping-teamup-dev")) {
  console.error(
    `❌ CI staging: NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=${authDomain} (attendu le projet dev).`
  );
  process.exit(1);
}

for (const name of ["NEXT_PUBLIC_APP_URL", "APP_URL"]) {
  const value = process.env[name].trim();
  if (value.includes("teamup.sqyping.fr")) {
    console.error(`❌ CI staging: ${name} pointe vers la production (${value}).`);
    process.exit(1);
  }
}

console.log("✅ CI staging: projet sqyping-teamup-dev, pas de repli production.");
