export const runtime = "nodejs";

import { checkRateLimit } from "@/lib/auth/rate-limit";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { requireExpenseManager } from "@/lib/expenses/api-auth";
import { expenseBeneficiarySearchSchema } from "@/lib/expenses/advances/schema";
import { searchExpenseBeneficiaries } from "@/lib/expenses/advances/search-beneficiaries";

export async function GET(req: Request) {
  const auth = await requireExpenseManager();
  if (!auth.ok) {
    return auth.response;
  }

  const rate = checkRateLimit(
    `expense-beneficiaries:${auth.session.uid}`,
    30,
    60 * 1000
  );
  if (!rate.allowed) {
    return jsonNoStore(
      { error: "Trop de recherches. Réessayez plus tard." },
      { status: 429 }
    );
  }

  const url = new URL(req.url);
  const parsed = expenseBeneficiarySearchSchema.safeParse({
    q: url.searchParams.get("q") ?? "",
  });
  if (!parsed.success) {
    return jsonNoStore({ error: "Recherche invalide" }, { status: 400 });
  }

  const beneficiaries = await searchExpenseBeneficiaries({
    db: auth.session.db,
    q: parsed.data.q,
  });
  return jsonNoStore({ beneficiaries });
}
