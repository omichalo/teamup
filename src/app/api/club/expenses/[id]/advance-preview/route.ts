export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { requireExpenseManager } from "@/lib/expenses/api-auth";
import { previewAdvanceAllocation } from "@/lib/expenses/advances/allocate";
import { listExpenseAdvances } from "@/lib/expenses/advances/store";
import { getExpenseClaim, listExpenseClaims } from "@/lib/expenses/store";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, context: RouteContext) {
  const auth = await requireExpenseManager();
  if (!auth.ok) {
    return auth.response;
  }
  const { id } = await context.params;
  const claim = await getExpenseClaim(auth.session.db, id);
  if (!claim || claim.status === "draft") {
    return jsonNoStore({ error: "Note introuvable" }, { status: 404 });
  }

  if (claim.status === "approved" || claim.status === "reimbursed") {
    const allocatedCents = claim.advanceAllocations.reduce(
      (sum, row) => sum + row.amountCents,
      0
    );
    return jsonNoStore({
      openAdvanceCents: allocatedCents,
      allocatedCents,
      netPayableCents: claim.netPayableCents ?? claim.totalTtcCents,
      remainderCents: 0,
      leftoverOpenCents: 0,
      pendingSubmittedCount: 0,
      allocations: claim.advanceAllocations,
      frozen: true,
    });
  }

  const advances = await listExpenseAdvances(auth.session.db, {
    beneficiaryUid: claim.createdByUid,
    statuses: ["paid"],
  });
  const pendingSubmittedCount = (
    await listExpenseClaims(auth.session.db, {
      createdByUid: claim.createdByUid,
      statuses: ["submitted"],
    })
  ).filter((other) => other.id !== claim.id).length;
  const plan = previewAdvanceAllocation({
    claimTotalCents: claim.totalTtcCents,
    advances,
  });
  return jsonNoStore({
    openAdvanceCents: advances.reduce((sum, a) => sum + a.remainingCents, 0),
    allocatedCents: plan.allocatedCents,
    netPayableCents: plan.netPayableCents,
    remainderCents: plan.remainderCents,
    leftoverOpenCents: plan.leftoverOpenCents,
    pendingSubmittedCount,
    allocations: plan.allocations,
    frozen: false,
  });
}
