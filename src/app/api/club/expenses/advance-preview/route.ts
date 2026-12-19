export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { requireExpenseSubmitter } from "@/lib/expenses/api-auth";
import { previewAdvanceAllocation } from "@/lib/expenses/advances/allocate";
import { listExpenseAdvances } from "@/lib/expenses/advances/store";
import { listExpenseClaims } from "@/lib/expenses/store";

export async function GET(req: Request) {
  const auth = await requireExpenseSubmitter();
  if (!auth.ok) {
    return auth.response;
  }
  const url = new URL(req.url);
  const totalRaw = url.searchParams.get("totalTtcCents");
  const totalTtcCents = totalRaw ? Number.parseInt(totalRaw, 10) : 0;
  if (!Number.isFinite(totalTtcCents) || totalTtcCents < 0) {
    return jsonNoStore({ error: "Montant invalide" }, { status: 400 });
  }

  const advances = await listExpenseAdvances(auth.session.db, {
    beneficiaryUid: auth.session.uid,
    statuses: ["paid"],
  });
  const excludeClaimId = url.searchParams.get("excludeClaimId");
  const pendingClaims = (
    await listExpenseClaims(auth.session.db, {
      createdByUid: auth.session.uid,
      statuses: ["submitted"],
    })
  ).filter((claim) => claim.id !== excludeClaimId).length;
  const plan = previewAdvanceAllocation({
    claimTotalCents: totalTtcCents,
    advances,
  });
  return jsonNoStore({
    openAdvanceCents: advances.reduce((sum, a) => sum + a.remainingCents, 0),
    allocatedCents: plan.allocatedCents,
    netPayableCents: plan.netPayableCents,
    remainderCents: plan.remainderCents,
    leftoverOpenCents: plan.leftoverOpenCents,
    pendingSubmittedCount: pendingClaims,
    allocations: plan.allocations,
    frozen: false,
  });
}
