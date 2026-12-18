import type { Firestore } from "firebase-admin/firestore";
import { USER_ROLES } from "@/lib/auth/roles";
import { adminAuth } from "@/lib/firebase-admin";

function normalizeEmail(value: string | undefined): string | null {
  const trimmed = value?.trim().toLowerCase();
  return trimmed && trimmed.includes("@") ? trimmed : null;
}

async function emailForUid(uid: string): Promise<string | null> {
  try {
    const record = await adminAuth.getUser(uid);
    return normalizeEmail(record.email);
  } catch {
    return null;
  }
}

/**
 * Destinataires des notifs d'inscription stage : comptes Firebase
 * aux rôles admin et secrétaire (adresses Auth, pas d'adresse en dur).
 */
export async function listCampAdminEmails(db: Firestore): Promise<string[]> {
  const [admins, secretaries] = await Promise.all([
    db.collection("users").where("role", "==", USER_ROLES.ADMIN).get(),
    db.collection("users").where("role", "==", USER_ROLES.SECRETARY).get(),
  ]);

  const emails = await Promise.all(
    [...admins.docs, ...secretaries.docs].map((doc) => emailForUid(doc.id))
  );
  return [...new Set(emails.filter((email): email is string => email !== null))];
}
