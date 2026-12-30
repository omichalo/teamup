import { COACH_REQUEST_STATUS, USER_ROLES } from "@/lib/auth/roles";
import type { CoachRequestStatus, UserRole } from "@/types";

const PRODUCTION_FIREBASE_PROJECT_ID = "sqyping-teamup";
const DEV_FIREBASE_PROJECT_ID = "sqyping-teamup-dev";

/** Mot de passe fixture des comptes émulateur. Jamais un secret de recette live. */
export const EMULATOR_SEED_PASSWORD_FIXTURE = "Emulator-TeamUp-1!";

export const EMULATOR_SEED_EMAIL_DOMAIN = "emulator.teamup.test";

export type EmulatorSeedAccount = {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  coachRequestStatus: CoachRequestStatus;
};

export const EMULATOR_SEED_ACCOUNTS: readonly EmulatorSeedAccount[] = [
  {
    uid: "emu-admin",
    email: `admin@${EMULATOR_SEED_EMAIL_DOMAIN}`,
    displayName: "Admin Émulateur",
    role: USER_ROLES.ADMIN,
    coachRequestStatus: COACH_REQUEST_STATUS.NONE,
  },
  {
    uid: "emu-secretary",
    email: `secretary@${EMULATOR_SEED_EMAIL_DOMAIN}`,
    displayName: "Secrétaire Émulateur",
    role: USER_ROLES.SECRETARY,
    coachRequestStatus: COACH_REQUEST_STATUS.NONE,
  },
  {
    uid: "emu-treasurer",
    email: `treasurer@${EMULATOR_SEED_EMAIL_DOMAIN}`,
    displayName: "Trésorier Émulateur",
    role: USER_ROLES.TREASURER,
    coachRequestStatus: COACH_REQUEST_STATUS.NONE,
  },
  {
    uid: "emu-coach",
    email: `coach@${EMULATOR_SEED_EMAIL_DOMAIN}`,
    displayName: "Coach Émulateur",
    role: USER_ROLES.COACH,
    coachRequestStatus: COACH_REQUEST_STATUS.APPROVED,
  },
  {
    uid: "emu-player",
    email: `player@${EMULATOR_SEED_EMAIL_DOMAIN}`,
    displayName: "Joueur Émulateur",
    role: USER_ROLES.PLAYER,
    coachRequestStatus: COACH_REQUEST_STATUS.NONE,
  },
];

type EnvLike = Record<string, string | undefined>;

export type EmulatorSeedAuthUser = {
  uid: string;
};

export type EmulatorSeedAuth = {
  getUser: (uid: string) => Promise<EmulatorSeedAuthUser>;
  getUserByEmail: (email: string) => Promise<EmulatorSeedAuthUser>;
  createUser: (properties: {
    uid: string;
    email: string;
    password: string;
    displayName: string;
    emailVerified: boolean;
  }) => Promise<EmulatorSeedAuthUser>;
  updateUser: (
    uid: string,
    properties: {
      email: string;
      password: string;
      displayName: string;
      emailVerified: boolean;
    }
  ) => Promise<EmulatorSeedAuthUser>;
  setCustomUserClaims: (
    uid: string,
    claims: Record<string, unknown>
  ) => Promise<void>;
};

export type EmulatorSeedDb = {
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

export function resolveEmulatorSeedProjectId(env: EnvLike = process.env): string {
  return (
    readTrimmed(env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) ||
    readTrimmed(env.FIREBASE_PROJECT_ID) ||
    readTrimmed(env.GCLOUD_PROJECT) ||
    DEV_FIREBASE_PROJECT_ID
  );
}

export function resolveEmulatorSeedPassword(env: EnvLike = process.env): string {
  return (
    readTrimmed(env.TEAMUP_EMULATOR_SEED_PASSWORD) ||
    EMULATOR_SEED_PASSWORD_FIXTURE
  );
}

export function assertEmulatorSeedAllowed(
  projectId: string,
  env: EnvLike = process.env
): void {
  if (projectId.trim() === PRODUCTION_FIREBASE_PROJECT_ID) {
    throw new Error(
      "Le seed émulateur est interdit avec le projet production sqyping-teamup."
    );
  }

  if (readTrimmed(env.FIREBASE_WEBAPP_CONFIG)) {
    throw new Error("Le seed émulateur est interdit sur App Hosting.");
  }

  if (
    !readTrimmed(env.FIREBASE_AUTH_EMULATOR_HOST) ||
    !readTrimmed(env.FIRESTORE_EMULATOR_HOST)
  ) {
    throw new Error(
      "Le seed émulateur exige FIREBASE_AUTH_EMULATOR_HOST et FIRESTORE_EMULATOR_HOST."
    );
  }
}

export function isSyntheticEmulatorEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith(`@${EMULATOR_SEED_EMAIL_DOMAIN}`);
}

async function resolveAuthUser(
  auth: EmulatorSeedAuth,
  account: EmulatorSeedAccount,
  password: string
): Promise<EmulatorSeedAuthUser> {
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

export async function seedFirebaseEmulators(params: {
  auth: EmulatorSeedAuth;
  db: EmulatorSeedDb;
  password: string;
  nowIso?: string;
}): Promise<{ uids: string[] }> {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const uids: string[] = [];

  for (const account of EMULATOR_SEED_ACCOUNTS) {
    if (!isSyntheticEmulatorEmail(account.email)) {
      throw new Error(`Email seed non synthétique: ${account.email}`);
    }

    const user = await resolveAuthUser(params.auth, account, params.password);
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
        seededBy: "emulator-seed",
        updatedAt: nowIso,
      },
      { merge: true }
    );
    uids.push(user.uid);
  }

  return { uids };
}
