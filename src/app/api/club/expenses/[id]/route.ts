export const runtime = "nodejs";

import { after } from "next/server";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import { fetchUserDisplayName } from "@/lib/auth/resolve-display-name";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  canAccessExpenseClaim,
  canEditExpenseDraft,
} from "@/lib/expenses/access";
import {
  invalidOriginResponse,
  requireExpenseSubmitter,
} from "@/lib/expenses/api-auth";
import {
  expenseClaimJson,
  expenseClaimNotFoundResponse,
} from "@/lib/expenses/claim-http";
import { isUsableCivilName, normalizeCivilName } from "@/lib/expenses/civil-name";
import { expenseClaimWriteSchema } from "@/lib/expenses/schema";
import {
  deleteExpenseClaimDraft,
  getExpenseClaim,
  syncUserDisplayNameIfNeeded,
  updateExpenseClaimDraft,
} from "@/lib/expenses/store";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, context: RouteContext) {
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

  return expenseClaimJson(claim);
}

export async function PATCH(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) {
    return invalidOriginResponse();
  }

  const auth = await requireExpenseSubmitter();
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  const claim = await getExpenseClaim(auth.session.db, id);
  if (!claim) {
    return jsonNoStore({ error: "Note introuvable" }, { status: 404 });
  }

  if (
    !canEditExpenseDraft({
      role: auth.session.role,
      uid: auth.session.uid,
      createdByUid: claim.createdByUid,
      status: claim.status,
    })
  ) {
    return jsonNoStore(
      { error: "Seuls les brouillons (ou notes refusées) du demandeur sont modifiables" },
      { status: 403 }
    );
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

  try {
    const updated = await updateExpenseClaimDraft({
      db: auth.session.db,
      claim,
      input: { ...parsed.data, submitterDisplayName: civilName },
    });

    const currentDisplayName = await fetchUserDisplayName(
      auth.session.db,
      auth.session.uid,
      { tokenName: auth.session.tokenName, email: auth.session.email }
    );
    after(async () => {
      await syncUserDisplayNameIfNeeded({
        db: auth.session.db,
        uid: auth.session.uid,
        civilName,
        currentDisplayName,
      });
    });

    return expenseClaimJson(updated);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Mise à jour impossible";
    return jsonNoStore({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) {
    return invalidOriginResponse();
  }

  const auth = await requireExpenseSubmitter();
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  const claim = await getExpenseClaim(auth.session.db, id);
  if (!claim) {
    return jsonNoStore({ error: "Note introuvable" }, { status: 404 });
  }

  if (claim.createdByUid !== auth.session.uid) {
    return jsonNoStore({ error: "Accès refusé" }, { status: 403 });
  }

  if (claim.status !== "draft") {
    return jsonNoStore(
      { error: "Seuls les brouillons peuvent être supprimés" },
      { status: 409 }
    );
  }

  try {
    await deleteExpenseClaimDraft({ db: auth.session.db, claim });
    logAuditAction(AUDIT_ACTIONS.EXPENSE_DRAFT_DELETED, auth.session.uid, {
      resource: "expenseClaim",
      resourceId: claim.id,
      success: true,
    });
    return jsonNoStore({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Suppression impossible";
    return jsonNoStore({ error: message }, { status: 400 });
  }
}
