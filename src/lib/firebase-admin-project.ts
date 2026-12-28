import * as fs from "fs";
import * as path from "path";

const PRODUCTION_FIREBASE_PROJECT_ID = "sqyping-teamup";

function readFirebaseWebAppProjectId(): string | undefined {
  if (!process.env.FIREBASE_WEBAPP_CONFIG) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(process.env.FIREBASE_WEBAPP_CONFIG) as {
      projectId?: string;
    };
    const projectId = parsed.projectId?.trim();
    return projectId || undefined;
  } catch {
    return undefined;
  }
}

function readServiceAccountProjectId(): string | undefined {
  const rawServiceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const serviceAccountPath = rawServiceAccountPath
    ?.trim()
    .replace(/^["']|["']$/g, "");
  if (!serviceAccountPath) {
    return undefined;
  }

  const resolvedPath = path.isAbsolute(serviceAccountPath)
    ? serviceAccountPath
    : path.resolve(process.cwd(), serviceAccountPath);
  if (!fs.existsSync(resolvedPath)) {
    return undefined;
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(resolvedPath, "utf8")) as {
      project_id?: string;
    };
    const projectId = parsed.project_id?.trim();
    return projectId || undefined;
  } catch {
    return undefined;
  }
}

/** Projet Firebase Admin : fail-closed, jamais de repli silencieux vers la prod. */
export function resolveFirebaseAdminProjectId(): string {
  const fromWebApp = readFirebaseWebAppProjectId();
  if (fromWebApp) {
    return fromWebApp;
  }

  const cloudProject =
    process.env.GCLOUD_PROJECT?.trim() ||
    process.env.GOOGLE_CLOUD_PROJECT?.trim();
  if (cloudProject) {
    return cloudProject;
  }

  const explicit =
    process.env.FB_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  if (explicit) {
    return explicit;
  }

  throw new Error(
    "Firebase project id manquant. Définir FIREBASE_WEBAPP_CONFIG, GCLOUD_PROJECT, FB_PROJECT_ID ou NEXT_PUBLIC_FIREBASE_PROJECT_ID."
  );
}

/**
 * Projet réellement utilisé par Firebase Admin.
 * Refuse un service account dont le project_id diverge de l'environnement.
 */
export function resolveEffectiveFirebaseAdminProjectId(): string {
  const envProjectId = resolveFirebaseAdminProjectId();
  const serviceAccountProjectId = readServiceAccountProjectId();
  if (
    serviceAccountProjectId &&
    serviceAccountProjectId !== envProjectId
  ) {
    throw new Error(
      `Firebase project mismatch: environment=${envProjectId}, serviceAccount=${serviceAccountProjectId}`
    );
  }
  return serviceAccountProjectId || envProjectId;
}

export function isProductionFirebaseProject(
  projectId = resolveEffectiveFirebaseAdminProjectId()
): boolean {
  return projectId === PRODUCTION_FIREBASE_PROJECT_ID;
}
