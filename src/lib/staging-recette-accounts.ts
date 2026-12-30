import { containsFirebaseSpecialCharacter } from "@/lib/auth/password-policy";
import { COACH_REQUEST_STATUS, USER_ROLES } from "@/lib/auth/roles";
import type { CoachRequestStatus, UserRole } from "@/types";

const PRODUCTION_FIREBASE_PROJECT_ID = "sqyping-teamup";
const STAGING_FIREBASE_PROJECT_ID = "sqyping-teamup-dev";

export const STAGING_RECETTE_EMAIL_DOMAIN = "recette.teamup.test";

export type StagingRecetteAccount = {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  coachRequestStatus: CoachRequestStatus;
  passwordEnv: string;
};

export const STAGING_RECETTE_ACCOUNTS: readonly StagingRecetteAccount[] = [
  {
    uid: "recette-admin",
    email: `admin@${STAGING_RECETTE_EMAIL_DOMAIN}`,
    displayName: "Admin Recette",
    role: USER_ROLES.ADMIN,
    coachRequestStatus: COACH_REQUEST_STATUS.NONE,
    passwordEnv: "TEAMUP_RECETTE_ADMIN_PASSWORD",
  },
  {
    uid: "recette-secretary",
    email: `secretary@${STAGING_RECETTE_EMAIL_DOMAIN}`,
    displayName: "Secrétaire Recette",
    role: USER_ROLES.SECRETARY,
    coachRequestStatus: COACH_REQUEST_STATUS.NONE,
    passwordEnv: "TEAMUP_RECETTE_SECRETARY_PASSWORD",
  },
  {
    uid: "recette-treasurer",
    email: `treasurer@${STAGING_RECETTE_EMAIL_DOMAIN}`,
    displayName: "Trésorier Recette",
    role: USER_ROLES.TREASURER,
    coachRequestStatus: COACH_REQUEST_STATUS.NONE,
    passwordEnv: "TEAMUP_RECETTE_TREASURER_PASSWORD",
  },
  {
    uid: "recette-coach",
    email: `coach@${STAGING_RECETTE_EMAIL_DOMAIN}`,
    displayName: "Coach Recette",
    role: USER_ROLES.COACH,
    coachRequestStatus: COACH_REQUEST_STATUS.APPROVED,
    passwordEnv: "TEAMUP_RECETTE_COACH_PASSWORD",
  },
  {
    uid: "recette-player",
    email: `player@${STAGING_RECETTE_EMAIL_DOMAIN}`,
    displayName: "Joueur Recette",
    role: USER_ROLES.PLAYER,
    coachRequestStatus: COACH_REQUEST_STATUS.NONE,
    passwordEnv: "TEAMUP_RECETTE_PLAYER_PASSWORD",
  },
];

export const STAGING_RECETTE_PASSWORD_ENV_NAMES: readonly string[] =
  STAGING_RECETTE_ACCOUNTS.map((account) => account.passwordEnv);

type EnvLike = Record<string, string | undefined>;

export type StagingRecetteAuthUser = {
  uid: string;
};

export type StagingRecetteAuth = {
  getUser: (uid: string) => Promise<StagingRecetteAuthUser>;
  getUserByEmail: (email: string) => Promise<StagingRecetteAuthUser>;
  createUser: (properties: {
    uid: string;
    email: string;
    password: string;
    displayName: string;
    emailVerified: boolean;
  }) => Promise<StagingRecetteAuthUser>;
  updateUser: (
    uid: string,
    properties: {
      email: string;
      password: string;
      displayName: string;
      emailVerified: boolean;
    }
  ) => Promise<StagingRecetteAuthUser>;
  setCustomUserClaims: (
    uid: string,
    claims: Record<string, unknown>
  ) => Promise<void>;
};

export type StagingRecetteDb = {
  collection: (name: string) => {
    doc: (id: string) => {
      set: (
        data: Record<string, unknown>,
        options?: { merge: boolean }
      ) => Promise<unknown>;
    };
  };
};

function readTrimmed(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function errorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return undefined;
  }
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" ? code : undefined;
}

export function isStagingRecetteEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith(`@${STAGING_RECETTE_EMAIL_DOMAIN}`);
}

export function assertStagingRecettePassword(password: string): void {
  if (password.length < 12) {
    throw new Error("Mot de passe recette trop court.");
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error("Mot de passe recette hors politique.");
  }
  if (!containsFirebaseSpecialCharacter(password)) {
    throw new Error("Mot de passe recette hors politique.");
  }
}

export function resolveStagingRecetteProjectId(
  env: EnvLike = process.env
): string {
  return (
    readTrimmed(env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) ||
    readTrimmed(env.FIREBASE_PROJECT_ID) ||
    readTrimmed(env.GCLOUD_PROJECT) ||
    STAGING_FIREBASE_PROJECT_ID
  );
}

export function assertStagingRecetteAllowed(
  projectId: string,
  env: EnvLike = process.env
): void {
  if (projectId.trim() === PRODUCTION_FIREBASE_PROJECT_ID) {
    throw new Error(
      "Les comptes de recette sont interdits sur le projet production sqyping-teamup."
    );
  }
  if (projectId.trim() !== STAGING_FIREBASE_PROJECT_ID) {
    throw new Error(
      "Les comptes de recette ne s'appliquent qu'au projet sqyping-teamup-dev."
    );
  }
  if (readTrimmed(env.FIREBASE_WEBAPP_CONFIG)) {
    throw new Error("Les comptes de recette sont interdits sur App Hosting.");
  }
  if (
    readTrimmed(env.FIREBASE_AUTH_EMULATOR_HOST) ||
    readTrimmed(env.FIRESTORE_EMULATOR_HOST) ||
    readTrimmed(env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS)
  ) {
    throw new Error(
      "Les comptes de recette staging ne s'écrivent pas dans les émulateurs."
    );
  }
}

export function resolveStagingRecettePasswords(
  env: EnvLike = process.env
): Record<string, string> {
  const passwords: Record<string, string> = {};
  for (const account of STAGING_RECETTE_ACCOUNTS) {
    const password = readTrimmed(env[account.passwordEnv]);
    if (!password) {
      throw new Error(`Secret manquant: ${account.passwordEnv}`);
    }
    assertStagingRecettePassword(password);
    passwords[account.uid] = password;
  }
  return passwords;
}

async function resolveAuthUser(
  auth: StagingRecetteAuth,
  account: StagingRecetteAccount,
  password: string
): Promise<StagingRecetteAuthUser> {
  try {
    const existing = await auth.getUser(account.uid);
    return auth.updateUser(existing.uid, {
      email: account.email,
      password,
      displayName: account.displayName,
      emailVerified: true,
    });
  } catch (error) {
    if (errorCode(error) !== "auth/user-not-found") {
      throw error;
    }
  }

  try {
    return await auth.createUser({
      uid: account.uid,
      email: account.email,
      password,
      displayName: account.displayName,
      emailVerified: true,
    });
  } catch (error) {
    if (errorCode(error) !== "auth/email-already-exists") {
      throw error;
    }
    const existing = await auth.getUserByEmail(account.email);
    return auth.updateUser(existing.uid, {
      email: account.email,
      password,
      displayName: account.displayName,
      emailVerified: true,
    });
  }
}

export async function provisionStagingRecetteAccounts(params: {
  auth: StagingRecetteAuth;
  db: StagingRecetteDb;
  passwords: Record<string, string>;
  nowIso?: string;
}): Promise<{ uids: string[] }> {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const uids: string[] = [];

  for (const account of STAGING_RECETTE_ACCOUNTS) {
    if (!isStagingRecetteEmail(account.email)) {
      throw new Error(`Email recette invalide: ${account.email}`);
    }
    const password = params.passwords[account.uid];
    if (!password) {
      throw new Error(`Mot de passe manquant pour ${account.uid}`);
    }
    assertStagingRecettePassword(password);

    const user = await resolveAuthUser(params.auth, account, password);
    await params.auth.setCustomUserClaims(user.uid, {
      role: account.role,
      coachRequestStatus: account.coachRequestStatus,
    });
    await params.db.collection("users").doc(user.uid).set(
      {
        email: account.email,
        displayName: account.displayName,
        role: account.role,
        coachRequestStatus: account.coachRequestStatus,
        appMaintainer: false,
        recetteAccount: true,
        updatedAt: nowIso,
      },
      { merge: true }
    );
    uids.push(user.uid);
  }

  return { uids };
}
