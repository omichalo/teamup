import type { Firestore } from "firebase-admin/firestore";

export type ExpenseBeneficiaryHit = {
  uid: string;
  displayName: string;
  email: string | null;
};

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export async function searchExpenseBeneficiaries(params: {
  db: Firestore;
  q: string;
  limit?: number;
}): Promise<ExpenseBeneficiaryHit[]> {
  const needle = normalize(params.q);
  const limit = params.limit ?? 12;
  const snap = await params.db.collection("users").limit(400).get();
  const hits: ExpenseBeneficiaryHit[] = [];

  for (const doc of snap.docs) {
    const data = doc.data();
    const displayName =
      typeof data.displayName === "string" ? data.displayName.trim() : "";
    const email = typeof data.email === "string" ? data.email.trim() : "";
    const haystack = normalize(`${displayName} ${email} ${doc.id}`);
    if (!haystack.includes(needle)) {
      continue;
    }
    hits.push({
      uid: doc.id,
      displayName: displayName || email || doc.id,
      email: email || null,
    });
    if (hits.length >= limit) {
      break;
    }
  }

  return hits;
}

export async function loadExpenseBeneficiary(params: {
  db: Firestore;
  uid: string;
}): Promise<ExpenseBeneficiaryHit | null> {
  const snap = await params.db.collection("users").doc(params.uid).get();
  if (!snap.exists) {
    return null;
  }
  const data = snap.data() ?? {};
  const displayName =
    typeof data.displayName === "string" ? data.displayName.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim() : "";
  return {
    uid: params.uid,
    displayName: displayName || email || params.uid,
    email: email || null,
  };
}
