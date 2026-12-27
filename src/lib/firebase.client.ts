import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { connectFirebaseAuthEmulator } from "@/lib/firebase-emulators";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
};

export const clientApp = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const clientAuth = getAuth(clientApp);
connectFirebaseAuthEmulator(clientAuth);

