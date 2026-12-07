export const runtime = "nodejs";

import { after } from "next/server";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import { fetchUserDisplayName } from "@/lib/auth/resolve-display-name";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  canSubmitExpense,
  isExpenseManager,
} from "@/lib/expenses/access";
import {
  invalidOriginResponse,
  requireExpenseSubmitter,
} from "@/lib/expenses/api-auth";
import { isUsableCivilName, normalizeCivilName } from "@/lib/expenses/civil-name";
import { applyExpenseClientFilters } from "@/lib/expenses/filter-claims";
import { expenseClaimWriteSchema, expenseListQuerySchema } from "@/lib/expenses/schema";
import { expenseClaimJson } from "@/lib/expenses/claim-http";
import { toPublicExpenseClaim } from "@/lib/expenses/public-claim";
import {
  createExpenseClaim,
  listExpenseClaims,
  syncUserDisplayNameIfNeeded,
} from "@/lib/expenses/store";
import type { ExpenseStatus } from "@/lib/expenses/types";

export async function GET(req: Request) {
  const auth = await requireExpenseSubmitter();
  if (!auth.ok) {
    return auth.response;
  }

  const url = new URL(req.url);
  const parsed = expenseListQuerySchema.safeParse({
    scope: url.searchParams.get("scope") ?? "mine",
    status: url.searchParams.get("status") ?? undefined,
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

  const { scope, status, ...clientFilters } = parsed.data;
  if (scope === "manage" && !isExpenseManager(auth.session.role)) {
    return jsonNoStore({ error: "Accès refusé" }, { status: 403 });
  }

  try {
    const claims =
      scope === "mine"
        ? await listExpenseClaims(auth.session.db, {
            createdByUid: auth.session.uid,
            statuses: status.length > 0 ? (status as ExpenseStatus[]) : undefined,
          })
        : await listExpenseClaims(auth.session.db, {
            statuses: status.length > 0 ? (status as ExpenseStatus[]) : undefined,
            excludeDraftsOfOthers: { viewerUid: auth.session.uid },
          });

    return jsonNoStore({
      claims: applyExpenseClientFilters(claims, clientFilters).map(
        toPublicExpenseClaim
      ),
    });
  } catch (error) {
    console.error("[api/club/expenses GET]", error);
    return jsonNoStore(
      { error: "Chargement impossible" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  if (!validateOrigin(req)) {
    return invalidOriginResponse();
  }

  const auth = await requireExpenseSubmitter();
  if (!auth.ok) {
    return auth.response;
  }
  if (!canSubmitExpense(auth.session.role)) {
    return jsonNoStore({ error: "Accès refusé" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonNoStore({ error: "JSON invalide" }, { status: 400 });
  }

  const parsed = expenseClaimWriteSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Données invalides", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const civilName = normalizeCivilName(parsed.data.submitterDisplayName);
  if (!isUsableCivilName(civilName)) {
    return jsonNoStore(
      {
        error:
          "Indiquez votre nom et prénom complets (pas un email ni un identifiant).",
      },
      { status: 400 }
    );
  }

  const currentDisplayName = await fetchUserDisplayName(
    auth.session.db,
    auth.session.uid,
    { tokenName: auth.session.tokenName, email: auth.session.email }
  );

  const claim = await createExpenseClaim({
    db: auth.session.db,
    uid: auth.session.uid,
    email: auth.session.email,
    input: { ...parsed.data, submitterDisplayName: civilName },
  });

  after(async () => {
    await syncUserDisplayNameIfNeeded({
      db: auth.session.db,
      uid: auth.session.uid,
      civilName,
      currentDisplayName,
    });
  });

  return expenseClaimJson(claim, { status: 201 });
}
