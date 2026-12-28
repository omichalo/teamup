import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Check the compilation AND the deployable standalone package.
for (const root of [".next", ".next/standalone/.next"]) {
  const manifest = JSON.parse(readFileSync(join(root, "server/functions-config-manifest.json"), "utf8"));
  const middleware = manifest.functions?.["/_middleware"];
  if (
    middleware?.runtime !== "nodejs" ||
    !middleware.matchers?.length ||
    !existsSync(join(root, "server/middleware.js"))
  ) {
    throw new Error(`Build invalide : middleware Node.js de protection des pages absent de ${root}.`);
  }
}
console.log("Middleware Node.js présent dans le build et l’artefact standalone.");
