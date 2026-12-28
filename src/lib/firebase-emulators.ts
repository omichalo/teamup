import type { Auth } from "firebase/auth";
import { connectAuthEmulator } from "firebase/auth";
import type { Firestore } from "firebase/firestore";
import { connectFirestoreEmulator } from "firebase/firestore";
import type { FirebaseStorage } from "firebase/storage";
import { connectStorageEmulator } from "firebase/storage";
import {
  assertFirebaseEmulatorsAllowed,
  isFirebaseEmulatorModeEnabled,
  parseEmulatorHostPort,
  resolveFirebaseEmulatorHosts,
} from "@/lib/firebase-emulator-config";

let authEmulatorConnected = false;
let firestoreEmulatorConnected = false;
let storageEmulatorConnected = false;

export function connectFirebaseAuthEmulator(auth: Auth): void {
  if (typeof window === "undefined") {
    return;
  }
  if (!isFirebaseEmulatorModeEnabled() || authEmulatorConnected) {
    return;
  }

  const projectId = auth.app.options.projectId;
  assertFirebaseEmulatorsAllowed(projectId);
  const { auth: authHost } = resolveFirebaseEmulatorHosts();
  connectAuthEmulator(auth, `http://${authHost}`, { disableWarnings: true });
  authEmulatorConnected = true;
}

export function connectFirebaseClientEmulators(
  auth: Auth,
  db: Firestore,
  storage: FirebaseStorage
): void {
  if (typeof window === "undefined") {
    return;
  }
  if (!isFirebaseEmulatorModeEnabled()) {
    return;
  }

  const projectId = auth.app.options.projectId;
  assertFirebaseEmulatorsAllowed(projectId);
  const hosts = resolveFirebaseEmulatorHosts();

  connectFirebaseAuthEmulator(auth);

  if (!firestoreEmulatorConnected) {
    const firestore = parseEmulatorHostPort(hosts.firestore);
    connectFirestoreEmulator(db, firestore.host, firestore.port);
    firestoreEmulatorConnected = true;
  }

  if (!storageEmulatorConnected) {
    const storageHost = parseEmulatorHostPort(hosts.storage);
    connectStorageEmulator(storage, storageHost.host, storageHost.port);
    storageEmulatorConnected = true;
  }
}
