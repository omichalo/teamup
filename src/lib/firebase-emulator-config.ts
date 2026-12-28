const PRODUCTION_FIREBASE_PROJECT_ID = "sqyping-teamup";

export const DEFAULT_FIREBASE_EMULATOR_HOSTS = {
  auth: "127.0.0.1:9099",
  firestore: "127.0.0.1:8080",
  storage: "127.0.0.1:9199",
} as const;

export type FirebaseEmulatorHosts = {
  auth: string;
  firestore: string;
  storage: string;
};

type EnvLike = Record<string, string | undefined>;

function readTrimmed(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function isTruthyFlag(value: string | undefined): boolean {
  const normalized = value?.trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes";
}

function readEnvValue(
  env: EnvLike | undefined,
  key: string,
  runtimeValue: string | undefined
): string | undefined {
  return env ? env[key] : runtimeValue;
}

// Accès STATIQUE obligatoire côté navigateur : Next.js n'inline les NEXT_PUBLIC_*
// que pour process.env.NEXT_PUBLIC_FOO, pas via un alias `env = process.env`.
function readPublicEmulatorFlag(env?: EnvLike): string | undefined {
  return readEnvValue(
    env,
    "NEXT_PUBLIC_USE_FIREBASE_EMULATORS",
    process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS
  );
}

function readPublicAuthEmulatorHost(env?: EnvLike): string | undefined {
  return readEnvValue(
    env,
    "NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST",
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST
  );
}

function readPublicFirestoreEmulatorHost(env?: EnvLike): string | undefined {
  return readEnvValue(
    env,
    "NEXT_PUBLIC_FIREBASE_FIRESTORE_EMULATOR_HOST",
    process.env.NEXT_PUBLIC_FIREBASE_FIRESTORE_EMULATOR_HOST
  );
}

function readPublicStorageEmulatorHost(env?: EnvLike): string | undefined {
  return readEnvValue(
    env,
    "NEXT_PUBLIC_FIREBASE_STORAGE_EMULATOR_HOST",
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_EMULATOR_HOST
  );
}

export function isFirebaseEmulatorModeEnabled(env?: EnvLike): boolean {
  return isTruthyFlag(readPublicEmulatorFlag(env));
}

export function hasFirebaseEmulatorHostConfigured(env?: EnvLike): boolean {
  const source = env ?? process.env;
  return Boolean(
    readTrimmed(source.FIRESTORE_EMULATOR_HOST) ||
      readTrimmed(source.FIREBASE_AUTH_EMULATOR_HOST) ||
      readTrimmed(source.FIREBASE_STORAGE_EMULATOR_HOST) ||
      readTrimmed(readPublicAuthEmulatorHost(env)) ||
      readTrimmed(readPublicFirestoreEmulatorHost(env)) ||
      readTrimmed(readPublicStorageEmulatorHost(env))
  );
}

export function resolveFirebaseEmulatorHosts(
  env?: EnvLike
): FirebaseEmulatorHosts {
  const source = env ?? process.env;
  return {
    auth:
      readTrimmed(readPublicAuthEmulatorHost(env)) ||
      readTrimmed(source.FIREBASE_AUTH_EMULATOR_HOST) ||
      DEFAULT_FIREBASE_EMULATOR_HOSTS.auth,
    firestore:
      readTrimmed(readPublicFirestoreEmulatorHost(env)) ||
      readTrimmed(source.FIRESTORE_EMULATOR_HOST) ||
      DEFAULT_FIREBASE_EMULATOR_HOSTS.firestore,
    storage:
      readTrimmed(readPublicStorageEmulatorHost(env)) ||
      readTrimmed(source.FIREBASE_STORAGE_EMULATOR_HOST) ||
      DEFAULT_FIREBASE_EMULATOR_HOSTS.storage,
  };
}

export function parseEmulatorHostPort(hostPort: string): {
  host: string;
  port: number;
} {
  const trimmed = hostPort.trim();
  const separator = trimmed.lastIndexOf(":");
  if (separator <= 0 || separator === trimmed.length - 1) {
    throw new Error(`Hôte émulateur Firebase invalide: ${hostPort}`);
  }
  const host = trimmed.slice(0, separator);
  const port = Number(trimmed.slice(separator + 1));
  if (!host || !Number.isInteger(port) || port <= 0) {
    throw new Error(`Hôte émulateur Firebase invalide: ${hostPort}`);
  }
  return { host, port };
}

export function assertFirebaseEmulatorsAllowed(
  projectId: string | undefined,
  env?: EnvLike
): void {
  const source = env ?? process.env;
  const emulatorRequested =
    isFirebaseEmulatorModeEnabled(env) ||
    hasFirebaseEmulatorHostConfigured(env);
  if (!emulatorRequested) {
    return;
  }

  if (projectId?.trim() === PRODUCTION_FIREBASE_PROJECT_ID) {
    throw new Error(
      "Les émulateurs Firebase sont interdits avec le projet production sqyping-teamup."
    );
  }

  if (readTrimmed(source.FIREBASE_WEBAPP_CONFIG)) {
    throw new Error(
      "Les émulateurs Firebase sont interdits sur App Hosting."
    );
  }
}

/** Pose les variables Admin SDK si le mode émulateur est activé. */
export function applyFirebaseAdminEmulatorEnv(
  projectId: string | undefined,
  env?: EnvLike
): void {
  const source = env ?? process.env;
  assertFirebaseEmulatorsAllowed(projectId, env);
  if (!isFirebaseEmulatorModeEnabled(env)) {
    return;
  }

  const hosts = resolveFirebaseEmulatorHosts(env);
  if (!readTrimmed(source.FIREBASE_AUTH_EMULATOR_HOST)) {
    source.FIREBASE_AUTH_EMULATOR_HOST = hosts.auth;
  }
  if (!readTrimmed(source.FIRESTORE_EMULATOR_HOST)) {
    source.FIRESTORE_EMULATOR_HOST = hosts.firestore;
  }
  if (!readTrimmed(source.FIREBASE_STORAGE_EMULATOR_HOST)) {
    source.FIREBASE_STORAGE_EMULATOR_HOST = hosts.storage;
  }
}
