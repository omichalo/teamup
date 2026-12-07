export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { canAccessExpenseClaim } from "@/lib/expenses/access";
import { requireExpenseSubmitter } from "@/lib/expenses/api-auth";
import { buildExpenseClaimPdf } from "@/lib/expenses/build-expense-pdf";
import { expenseClaimNotFoundResponse } from "@/lib/expenses/claim-http";
import { getExpenseClaim } from "@/lib/expenses/store";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: Request, context: RouteContext) {
  const auth = await requireExpenseSubmitter();
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  const claim = await getExpenseClaim(auth.session.db, id);
  if (
    !claim ||
    !canAccessExpenseClaim({
      role: auth.session.role,
      uid: auth.session.uid,
      createdByUid: claim.createdByUid,
      status: claim.status,
    })
  ) {
    return expenseClaimNotFoundResponse();
  }

  if (claim.status === "draft") {
    return jsonNoStore(
      { error: "PDF disponible après soumission de la note" },
      { status: 409 }
    );
  }

  const dispositionParam = new URL(req.url).searchParams.get("disposition");
  const disposition =
    dispositionParam === "attachment" ? "attachment" : "inline";

  try {
    const pdf = await buildExpenseClaimPdf(claim);
    const filename = `note-de-frais-${claim.id}.pdf`;
    return new NextResponse(Buffer.from(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${disposition}; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[expenses] pdf", error);
    return jsonNoStore({ error: "Génération PDF impossible" }, { status: 500 });
  }
}
