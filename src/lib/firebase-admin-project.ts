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

export function isProductionFirebaseProject(
  projectId = resolveFirebaseAdminProjectId()
): boolean {
  return projectId === PRODUCTION_FIREBASE_PROJECT_ID;
}
