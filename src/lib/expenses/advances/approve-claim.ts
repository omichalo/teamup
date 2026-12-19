import type { Firestore } from "firebase-admin/firestore";
import { FieldValue } from "firebase-admin/firestore";
import { EXPENSE_CLAIMS_COLLECTION } from "@/lib/expenses/constants";
import {
  ExpenseTransitionConflictError,
  getExpenseClaim,
} from "@/lib/expenses/store";
import type { ExpenseClaim, ExpenseStatusHistoryEntry } from "@/lib/expenses/types";
import { allocateAdvancesFifo, applyAllocationToRemaining } from "./allocate";
import { EXPENSE_ADVANCES_COLLECTION } from "./constants";
import { mapExpenseAdvanceDoc } from "./store";
import type {
  ExpenseAdvance,
  ExpenseAdvanceRemainderAction,
  ExpenseAdvanceStatus,
} from "./types";

export class ExpenseAdvanceAllocationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExpenseAdvanceAllocationError";
  }
}

export type ApproveExpenseClaimWithAdvancesResult = {
  claim: ExpenseClaim;
  dueAdvances: ExpenseAdvance[];
};

export async function approveExpenseClaimWithAdvances(params: {
  db: Firestore;
  claim: ExpenseClaim;
  reviewerUid: string;
  reviewerName: string;
  remainderAction?: ExpenseAdvanceRemainderAction;
}): Promise<ApproveExpenseClaimWithAdvancesResult> {
  const claimRef = params.db
    .collection(EXPENSE_CLAIMS_COLLECTION)
    .doc(params.claim.id);
  const now = new Date().toISOString();
  const dueAdvances: ExpenseAdvance[] = [];

  await params.db.runTransaction(async (tx) => {
    dueAdvances.length = 0;
    const claimSnap = await tx.get(claimRef);
    if (!claimSnap.exists) {
      throw new Error("Note introuvable");
    }
    if (claimSnap.get("status") !== params.claim.status) {
      throw new ExpenseTransitionConflictError();
    }

    const advancesQuery = params.db
      .collection(EXPENSE_ADVANCES_COLLECTION)
      .where("beneficiaryUid", "==", params.claim.createdByUid)
      .limit(200);
    const advancesSnap = await tx.get(advancesQuery);
    const advances = advancesSnap.docs.map((doc) =>
      mapExpenseAdvanceDoc(doc.id, (doc.data() ?? {}) as Record<string, unknown>)
    );
    const plan = allocateAdvancesFifo({
      claimTotalCents: params.claim.totalTtcCents,
      advances,
    });

    if (plan.remainderCents > 0 && !params.remainderAction) {
      throw new ExpenseAdvanceAllocationError(
        "Indiquez si le reliquat d’avance reste ouvert ou doit être rendu."
      );
    }

    const allocatedById = new Map(
      plan.allocations.map((row) => [row.advanceId, row.amountCents])
    );

    for (const doc of advancesSnap.docs) {
      const current = mapExpenseAdvanceDoc(
        doc.id,
        (doc.data() ?? {}) as Record<string, unknown>
      );
      if (current.status !== "paid") {
        continue;
      }
      const allocated = allocatedById.get(doc.id) ?? 0;
      const remaining =
        allocated > 0
          ? applyAllocationToRemaining(current.remainingCents, allocated)
          : current.remainingCents;
      if (allocated <= 0) {
        continue;
      }

      let nextStatus: ExpenseAdvanceStatus = current.status;
      const patch: Record<string, unknown> = {
        remainingCents: remaining,
        updatedAt: now,
      };
      if (remaining === 0) {
        nextStatus = "settled";
      } else if (params.remainderAction === "due") {
        nextStatus = "due";
        patch.dueAt = now;
      }
      if (nextStatus !== current.status) {
        patch.status = nextStatus;
        patch.statusHistory = FieldValue.arrayUnion({
          status: nextStatus,
          at: now,
          byUid: params.reviewerUid,
          byDisplayName: params.reviewerName,
        });
      }
      tx.update(doc.ref, patch);
      if (nextStatus === "due") {
        dueAdvances.push({
          ...current,
          remainingCents: remaining,
          status: "due",
          dueAt: now,
          updatedAt: now,
        });
      }
    }

    const historyEntry: ExpenseStatusHistoryEntry = {
      status: "approved",
      at: now,
      byUid: params.reviewerUid,
      byDisplayName: params.reviewerName,
    };
    tx.update(claimRef, {
      status: "approved",
      reviewedByUid: params.reviewerUid,
      reviewedByDisplayName: params.reviewerName,
      reviewedAt: now,
      rejectionReason: null,
      advanceAllocations: plan.allocations,
      netPayableCents: plan.netPayableCents,
      updatedAt: now,
      statusHistory: FieldValue.arrayUnion(historyEntry),
    });
  });

  const updated = await getExpenseClaim(params.db, params.claim.id);
  if (!updated) {
    throw new Error("Note introuvable après validation");
  }
  return { claim: updated, dueAdvances };
}
