import {
  hasFirebaseEmulatorHostConfigured,
  isFirebaseEmulatorModeEnabled,
} from "@/lib/firebase-emulator-config";

type EnvLike = Record<string, string | undefined>;

export type MailOutboundMode = "live" | "sink";
export type DiscordOutboundMode = "live" | "dry-run";

function readTrimmed(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function isTruthyFlag(value: string | undefined): boolean {
  const normalized = value?.trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes";
}

function readEnv(env: EnvLike | undefined, key: string): string | undefined {
  if (env) {
    return env[key];
  }
  return process.env[key];
}

/** Runtime isolé : émulateurs ou Cloud Agent. Jamais App Hosting. */
export function isIsolatedAgentRuntime(env?: EnvLike): boolean {
  if (readTrimmed(readEnv(env, "FIREBASE_WEBAPP_CONFIG"))) {
    return false;
  }
  if (isTruthyFlag(readEnv(env, "TEAMUP_CLOUD_AGENT"))) {
    return true;
  }
  if (env) {
    return (
      isFirebaseEmulatorModeEnabled(env) ||
      hasFirebaseEmulatorHostConfigured(env)
    );
  }
  return (
    isFirebaseEmulatorModeEnabled() || hasFirebaseEmulatorHostConfigured()
  );
}

function resolveRequestedMode(
  raw: string | undefined,
  allowed: readonly string[],
  label: string
): string | undefined {
  const value = readTrimmed(raw)?.toLowerCase();
  if (!value) {
    return undefined;
  }
  if (!allowed.includes(value)) {
    throw new Error(`${label} invalide: ${value}`);
  }
  return value;
}

export function resolveMailOutboundMode(env?: EnvLike): MailOutboundMode {
  const isolated = isIsolatedAgentRuntime(env);
  const requested = resolveRequestedMode(
    readEnv(env, "TEAMUP_MAIL_MODE"),
    ["live", "sink"],
    "TEAMUP_MAIL_MODE"
  );
  if (requested === "live" && isolated) {
    throw new Error(
      "L'envoi SMTP réel est interdit en environnement isolé (émulateur ou Cloud Agent)."
    );
  }
  if (requested === "sink" || isolated) {
    return "sink";
  }
  return "live";
}

export function resolveDiscordOutboundMode(
  env?: EnvLike
): DiscordOutboundMode {
  const isolated = isIsolatedAgentRuntime(env);
  const requested = resolveRequestedMode(
    readEnv(env, "TEAMUP_DISCORD_MODE"),
    ["live", "dry-run"],
    "TEAMUP_DISCORD_MODE"
  );
  if (requested === "live" && isolated) {
    throw new Error(
      "Les appels Discord réels sont interdits en environnement isolé (émulateur ou Cloud Agent)."
    );
  }
  if (requested === "dry-run" || isolated) {
    return "dry-run";
  }
  return "live";
}

export function isDiscordDryRun(env?: EnvLike): boolean {
  return resolveDiscordOutboundMode(env) === "dry-run";
}

export function isMailSink(env?: EnvLike): boolean {
  return resolveMailOutboundMode(env) === "sink";
}
