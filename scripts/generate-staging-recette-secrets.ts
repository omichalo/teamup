#!/usr/bin/env tsx

/**
 * Génère les mots de passe recette dans `.env.recette.local` (gitignoré).
 * N'affiche aucune valeur.
 *
 *   npx tsx scripts/generate-staging-recette-secrets.ts
 */
import { randomBytes } from "crypto";
import { existsSync, writeFileSync } from "fs";
import { STAGING_RECETTE_PASSWORD_ENV_NAMES } from "../src/lib/staging-recette-accounts";

const OUTPUT_PATH = ".env.recette.local";

function generatePassword(): string {
  const alphabet =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#%&*?";
  const bytes = randomBytes(24);
  let body = "";
  for (const byte of bytes) {
    body += alphabet[byte % alphabet.length];
  }
  return `Rc1!${body}`;
}

function main(): void {
  const force = process.argv.includes("--force");
  if (existsSync(OUTPUT_PATH) && !force) {
    throw new Error(
      `${OUTPUT_PATH} existe déjà. Relancer avec --force pour régénérer.`
    );
  }

  const lines = [
    "# Comptes de recette staging. Ne jamais committer. Ne jamais coller dans le chat.",
    ...STAGING_RECETTE_PASSWORD_ENV_NAMES.map(
      (name) => `${name}=${generatePassword()}`
    ),
    "",
  ];
  writeFileSync(OUTPUT_PATH, lines.join("\n"), { encoding: "utf8", mode: 0o600 });
  console.log(
    `Secrets recette écrits dans ${OUTPUT_PATH} (${STAGING_RECETTE_PASSWORD_ENV_NAMES.length} noms). Aucune valeur affichée.`
  );
}

try {
  main();
} catch (error: unknown) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
