export const runtime = "nodejs";

import { after } from "next/server";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import { fetchUserDisplayName } from "@/lib/auth/resolve-display-name";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { isExpenseManager } from "@/lib/expenses/access";
import {
  invalidOriginResponse,
  requireExpenseManager,
  requireExpenseSubmitter,
} from "@/lib/expenses/api-auth";
import { isUsableCivilName, normalizeCivilName } from "@/lib/expenses/civil-name";
import {
  expenseAdvanceCreateByManagerSchema,
  expenseAdvanceListQuerySchema,
  expenseAdvanceRequestSchema,
} from "@/lib/expenses/advances/schema";
import { loadExpenseBeneficiary } from "@/lib/expenses/advances/search-beneficiaries";
import {
  createExpenseAdvance,
  listExpenseAdvances,
} from "@/lib/expenses/advances/store";
import { notifyManagersOfAdvanceRequest } from "@/lib/expenses/advances/dispatch-notifications";
import type { ExpenseAdvanceStatus } from "@/lib/expenses/advances/types";

export async function GET(req: Request) {
  const auth = await requireExpenseSubmitter();
  if (!auth.ok) {
    return auth.response;
  }

  const url = new URL(req.url);
  const parsed = expenseAdvanceListQuerySchema.safeParse({
    scope: url.searchParams.get("scope") ?? "mine",
    status: url.searchParams.get("status") ?? undefined,
  });
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Paramètres invalides", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { scope, status } = parsed.data;
  if (scope === "manage" && !isExpenseManager(auth.session.role)) {
    return jsonNoStore({ error: "Accès refusé" }, { status: 403 });
  }

  try {
    const statusFilter =
      status.length > 0 ? (status as ExpenseAdvanceStatus[]) : undefined;
    const advances =
      scope === "mine"
        ? await listExpenseAdvances(auth.session.db, {
            beneficiaryUid: auth.session.uid,
            ...(statusFilter ? { statuses: statusFilter } : {}),
          })
        : await listExpenseAdvances(
            auth.session.db,
            statusFilter ? { statuses: statusFilter } : {}
          );
    return jsonNoStore({ advances });
  } catch (error) {
    console.error("[api/club/expenses/advances GET]", error);
    return jsonNoStore({ error: "Chargement impossible" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!validateOrigin(req)) {
    return invalidOriginResponse();
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonNoStore({ error: "JSON invalide" }, { status: 400 });
  }

  const asManager =
    body &&
    typeof body === "object" &&
    "beneficiaryUid" in (body as Record<string, unknown>);

  if (asManager) {
    const auth = await requireExpenseManager();
    if (!auth.ok) {
      return auth.response;
    }
    const parsed = expenseAdvanceCreateByManagerSchema.safeParse(body);
    if (!parsed.success) {
      return jsonNoStore(
        { error: "Données invalides", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const beneficiary = await loadExpenseBeneficiary({
      db: auth.session.db,
      uid: parsed.data.beneficiaryUid,
    });
    if (!beneficiary) {
      return jsonNoStore(
        { error: "Bénéficiaire introuvable (compte TeamUp requis)" },
        { status: 400 }
      );
    }
    const actorName =
      (await fetchUserDisplayName(auth.session.db, auth.session.uid, {
        tokenName: auth.session.tokenName,
        email: auth.session.email,
      })) ?? "Trésorier";
    const civilName = normalizeCivilName(parsed.data.beneficiaryDisplayName);
    const advance = await createExpenseAdvance({
      db: auth.session.db,
      beneficiaryUid: beneficiary.uid,
      beneficiaryDisplayName: isUsableCivilName(civilName)
        ? civilName
        : beneficiary.displayName,
      beneficiaryEmail: beneficiary.email,
      requestedByUid: auth.session.uid,
      amountCents: parsed.data.amountCents,
      purpose: parsed.data.purpose,
      status: "approved",
      actorUid: auth.session.uid,
      actorDisplayName: actorName,
    });
    logAuditAction(AUDIT_ACTIONS.EXPENSE_ADVANCE_CREATED, auth.session.uid, {
      resource: "expenseAdvance",
      resourceId: advance.id,
      details: { amountCents: advance.amountCents, byManager: true },
      success: true,
    });
    return jsonNoStore({ advance }, { status: 201 });
  }

  const auth = await requireExpenseSubmitter();
  if (!auth.ok) {
    return auth.response;
  }
  const parsed = expenseAdvanceRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Données invalides", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const civilName = normalizeCivilName(parsed.data.beneficiaryDisplayName);
  if (!isUsableCivilName(civilName)) {
    return jsonNoStore(
      {
        error:
          "Indiquez votre nom et prénom complets (pas un email ni un identifiant).",
      },
      { status: 400 }
    );
  }
  const advance = await createExpenseAdvance({
    db: auth.session.db,
    beneficiaryUid: auth.session.uid,
    beneficiaryDisplayName: civilName,
    beneficiaryEmail: auth.session.email,
    requestedByUid: auth.session.uid,
    amountCents: parsed.data.amountCents,
    purpose: parsed.data.purpose,
    status: "requested",
    actorUid: auth.session.uid,
    actorDisplayName: civilName,
  });
  logAuditAction(AUDIT_ACTIONS.EXPENSE_ADVANCE_REQUESTED, auth.session.uid, {
    resource: "expenseAdvance",
    resourceId: advance.id,
    details: { amountCents: advance.amountCents },
    success: true,
  });
  after(async () => {
    await notifyManagersOfAdvanceRequest({
      db: auth.session.db,
      req,
      advance,
    });
  });
  return jsonNoStore({ advance }, { status: 201 });
}
