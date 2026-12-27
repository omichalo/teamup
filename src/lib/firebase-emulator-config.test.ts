import {
  applyFirebaseAdminEmulatorEnv,
  assertFirebaseEmulatorsAllowed,
  hasFirebaseEmulatorHostConfigured,
  isFirebaseEmulatorModeEnabled,
  parseEmulatorHostPort,
  resolveFirebaseEmulatorHosts,
} from "@/lib/firebase-emulator-config";

describe("firebase-emulator-config", () => {
  it("n'active le mode émulateur que si le flag public est vrai", () => {
    expect(isFirebaseEmulatorModeEnabled({})).toBe(false);
    expect(
      isFirebaseEmulatorModeEnabled({
        NEXT_PUBLIC_USE_FIREBASE_EMULATORS: "true",
      })
    ).toBe(true);
  });

  it("résout les hôtes par défaut quand aucun override n'est fourni", () => {
    expect(resolveFirebaseEmulatorHosts({})).toEqual({
      auth: "127.0.0.1:9099",
      firestore: "127.0.0.1:8080",
      storage: "127.0.0.1:9199",
    });
  });

  it("préfère les hôtes publics puis les hôtes Admin", () => {
    expect(
      resolveFirebaseEmulatorHosts({
        NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:19099",
        FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
        FIRESTORE_EMULATOR_HOST: "127.0.0.1:18080",
      })
    ).toEqual({
      auth: "127.0.0.1:19099",
      firestore: "127.0.0.1:18080",
      storage: "127.0.0.1:9199",
    });
  });

  it("détecte un hôte émulateur déjà configuré", () => {
    expect(hasFirebaseEmulatorHostConfigured({})).toBe(false);
    expect(
      hasFirebaseEmulatorHostConfigured({
        FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
      })
    ).toBe(true);
  });

  it("refuse les émulateurs sur le projet production", () => {
    expect(() =>
      assertFirebaseEmulatorsAllowed("sqyping-teamup", {
        NEXT_PUBLIC_USE_FIREBASE_EMULATORS: "true",
      })
    ).toThrow(/production/);
  });

  it("refuse les émulateurs sur App Hosting", () => {
    expect(() =>
      assertFirebaseEmulatorsAllowed("sqyping-teamup-dev", {
        FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
        FIREBASE_WEBAPP_CONFIG: '{"projectId":"sqyping-teamup-dev"}',
      })
    ).toThrow(/App Hosting/);
  });

  it("autorise les émulateurs sur le projet dev", () => {
    expect(() =>
      assertFirebaseEmulatorsAllowed("sqyping-teamup-dev", {
        NEXT_PUBLIC_USE_FIREBASE_EMULATORS: "true",
      })
    ).not.toThrow();
  });

  it("pose les variables Admin quand le mode émulateur est actif", () => {
    const env: Record<string, string | undefined> = {
      NEXT_PUBLIC_USE_FIREBASE_EMULATORS: "true",
    };
    applyFirebaseAdminEmulatorEnv("sqyping-teamup-dev", env);
    expect(env.FIREBASE_AUTH_EMULATOR_HOST).toBe("127.0.0.1:9099");
    expect(env.FIRESTORE_EMULATOR_HOST).toBe("127.0.0.1:8080");
    expect(env.FIREBASE_STORAGE_EMULATOR_HOST).toBe("127.0.0.1:9199");
  });

  it("lit le flag public runtime sans objet env injecté", () => {
    const previous = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS;
    process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS = "true";
    try {
      expect(isFirebaseEmulatorModeEnabled()).toBe(true);
    } finally {
      if (previous === undefined) {
        delete process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS;
      } else {
        process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS = previous;
      }
    }
  });

  it("parse un hôte:port valide et rejette une valeur incomplete", () => {
    expect(parseEmulatorHostPort("127.0.0.1:8080")).toEqual({
      host: "127.0.0.1",
      port: 8080,
    });
    expect(() => parseEmulatorHostPort("localhost")).toThrow(/invalide/);
  });
});
