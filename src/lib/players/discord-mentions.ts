import {
  FieldValue,
  type DocumentData,
  type DocumentReference,
  type Firestore,
} from "firebase-admin/firestore";

function mentionsOf(data: DocumentData | undefined): string[] {
  const raw = data?.discordMentions;
  return Array.isArray(raw)
    ? raw.filter((id): id is string => typeof id === "string")
    : [];
}

export async function addDiscordMention(
  db: Firestore,
  ref: DocumentReference,
  userId: string,
): Promise<"added" | "already"> {
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const mentions = mentionsOf(snap.data());
    if (mentions.includes(userId)) {
      return "already";
    }
    tx.update(ref, {
      discordMentions: FieldValue.arrayUnion(userId),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return "added";
  });
}

export async function removeDiscordMention(
  db: Firestore,
  ref: DocumentReference,
  userId: string,
): Promise<void> {
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      return;
    }
    tx.update(ref, {
      discordMentions: FieldValue.arrayRemove(userId),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}

export async function moveDiscordMention(params: {
  db: Firestore;
  fromRef: DocumentReference;
  toRef: DocumentReference;
  userId: string;
}): Promise<void> {
  await params.db.runTransaction(async (tx) => {
    const [fromSnap, toSnap] = await Promise.all([
      tx.get(params.fromRef),
      tx.get(params.toRef),
    ]);
    if (fromSnap.exists) {
      tx.update(params.fromRef, {
        discordMentions: FieldValue.arrayRemove(params.userId),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
    const toMentions = mentionsOf(toSnap.data());
    if (!toMentions.includes(params.userId)) {
      tx.update(params.toRef, {
        discordMentions: FieldValue.arrayUnion(params.userId),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  });
}
