export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { requireRegistrationManager } from "@/lib/club-registration/payment/api-auth";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { getFirestoreAdmin } from "@/lib/firebase-admin";
import { buildExpenseSageCsv } from "@/lib/expenses/export-sage";
import { applyExpenseClientFilters } from "@/lib/expenses/filter-claims";
import { expenseListQuerySchema } from "@/lib/expenses/schema";
import { listExpenseClaims } from "@/lib/expenses/store";
import { listExpenseAdvances } from "@/lib/expenses/advances/store";
import type { ExpenseStatus } from "@/lib/expenses/types";

/**
 * Export Sage notes de frais — mêmes rôles que `/api/club/accounting-export`
 * (ADMIN + SECRETARY), pas les trésoriers.
 */
export async function GET(req: Request) {
  const auth = await requireRegistrationManager();
  if (!auth.ok) {
    return jsonNoStore({ error: auth.error }, { status: auth.status });
  }

  const url = new URL(req.url);
  const parsed = expenseListQuerySchema.safeParse({
    scope: "manage",
    status: url.searchParams.get("status") ?? "approved,reimbursed",
    q: url.searchParams.get("q") ?? undefined,
    category: url.searchParams.get("category") ?? undefined,
    payoutMethod: url.searchParams.get("payoutMethod") ?? undefined,
    minTtcCents: url.searchParams.get("minTtcCents") ?? undefined,
    maxTtcCents: url.searchParams.get("maxTtcCents") ?? undefined,
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
  });
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Paramètres invalides", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { status, ...clientFilters } = parsed.data;
  const statuses =
    status.length > 0
      ? (status as ExpenseStatus[])
      : (["approved", "reimbursed"] as ExpenseStatus[]);

  const db = getFirestoreAdmin();
  const claims = applyExpenseClientFilters(
    await listExpenseClaims(db, {
      statuses,
      excludeDraftsOfOthers: { viewerUid: auth.uid },
    }),
    clientFilters
  );

  const advances = await listExpenseAdvances(db, {
    statuses: ["paid", "due", "settled"],
  });
  const csv = buildExpenseSageCsv(claims, advances);
  logAuditAction(AUDIT_ACTIONS.EXPENSE_EXPORTED, auth.uid, {
    resource: "expenseClaimExport",
    details: { count: claims.length, advanceCount: advances.length },
    success: true,
  });

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="notes-de-frais-sage.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
