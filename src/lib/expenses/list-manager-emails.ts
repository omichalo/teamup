import type { Firestore } from "firebase-admin/firestore";
import { USER_ROLES } from "@/lib/auth/roles";

export async function listExpenseManagerEmails(
  db: Firestore,
  options?: { excludeUid?: string }
): Promise<string[]> {
  const [admins, treasurers] = await Promise.all([
    db.collection("users").where("role", "==", USER_ROLES.ADMIN).get(),
    db.collection("users").where("role", "==", USER_ROLES.TREASURER).get(),
  ]);

  const emails = new Set<string>();
  for (const snap of [...admins.docs, ...treasurers.docs]) {
    if (options?.excludeUid && snap.id === options.excludeUid) {
      continue;
    }
    const email = snap.data()?.email;
    if (typeof email === "string" && email.includes("@")) {
      emails.add(email.trim().toLowerCase());
    }
  }
  return [...emails];
}
