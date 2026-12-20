import type { Firestore } from "firebase-admin/firestore";
import { USER_ROLES } from "@/lib/auth/roles";
import { adminAuth } from "@/lib/firebase-admin";
import { selectCampAdminRecipientUids } from "./admin-email-recipients";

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
 * `excludeUid` retire l'auteur de la saisie, pour qu'il ne se notifie pas lui-même.
 */
export async function listCampAdminEmails(
  db: Firestore,
  options?: { excludeUid?: string }
): Promise<string[]> {
  const [admins, secretaries] = await Promise.all([
    db.collection("users").where("role", "==", USER_ROLES.ADMIN).get(),
    db.collection("users").where("role", "==", USER_ROLES.SECRETARY).get(),
  ]);

  const recipientUids = selectCampAdminRecipientUids(
    [...admins.docs, ...secretaries.docs].map((doc) => doc.id),
    options?.excludeUid
  );
  const emails = await Promise.all(recipientUids.map((uid) => emailForUid(uid)));
  return [...new Set(emails.filter((email): email is string => email !== null))];
}
