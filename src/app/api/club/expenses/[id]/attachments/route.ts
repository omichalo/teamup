export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import { checkRateLimit } from "@/lib/auth/rate-limit";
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
  expenseClaimWithAttachmentJson,
} from "@/lib/expenses/claim-http";
import { EXPENSE_ATTACHMENT_MAX_PER_LINE } from "@/lib/expenses/constants";
import {
  addExpenseAttachment,
  getExpenseClaim,
  removeExpenseAttachment,
} from "@/lib/expenses/store";
import {
  deleteExpenseAttachmentObject,
  readExpenseAttachmentBuffer,
  uploadExpenseAttachment,
} from "@/lib/expenses/upload-attachment";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) {
    return invalidOriginResponse();
  }

  const auth = await requireExpenseSubmitter();
  if (!auth.ok) {
    return auth.response;
  }

  const rate = checkRateLimit(`expense-upload:${auth.session.uid}`, 30, 60 * 60 * 1000);
  if (!rate.allowed) {
    return jsonNoStore({ error: "Trop de téléversements" }, { status: 429 });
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
      { error: "Pièces jointes modifiables uniquement sur brouillon / refus" },
      { status: 403 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return jsonNoStore({ error: "Formulaire invalide" }, { status: 400 });
  }

  const file = formData.get("file");
  const lineIdRaw = formData.get("lineId");
  if (!(file instanceof File)) {
    return jsonNoStore({ error: "Fichier manquant" }, { status: 400 });
  }

  if (typeof lineIdRaw === "string" && lineIdRaw.length > 0) {
    const targetLine = claim.lines.find((line) => line.id === lineIdRaw);
    if (!targetLine) {
      return jsonNoStore({ error: "Ligne introuvable" }, { status: 400 });
    }
    if (targetLine.attachmentIds.length >= EXPENSE_ATTACHMENT_MAX_PER_LINE) {
      return jsonNoStore(
        {
          error: `Maximum ${EXPENSE_ATTACHMENT_MAX_PER_LINE} justificatifs par ligne`,
        },
        { status: 400 }
      );
    }
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const attachment = await uploadExpenseAttachment({
      uid: auth.session.uid,
      claimId: claim.id,
      buffer,
      contentType: file.type || "application/octet-stream",
      fileName: file.name || "justificatif",
    });

    let updated = await addExpenseAttachment({
      db: auth.session.db,
      claimId: claim.id,
      attachment,
    });

    if (typeof lineIdRaw === "string" && lineIdRaw.length > 0) {
      const lines = updated.lines.map((line) =>
        line.id === lineIdRaw && !line.attachmentIds.includes(attachment.id)
          ? {
              ...line,
              attachmentIds: [...line.attachmentIds, attachment.id],
            }
          : line
      );
      await auth.session.db.collection("expenseClaims").doc(claim.id).update({
        lines,
        updatedAt: new Date().toISOString(),
      });
      const refreshed = await getExpenseClaim(auth.session.db, claim.id);
      if (refreshed) {
        updated = refreshed;
      }
    }

    return expenseClaimWithAttachmentJson({
      claim: updated,
      attachment,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Téléversement impossible";
    return jsonNoStore({ error: message }, { status: 400 });
  }
}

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

  const attachmentId = new URL(req.url).searchParams.get("attachmentId");
  if (!attachmentId) {
    return jsonNoStore({ error: "attachmentId requis" }, { status: 400 });
  }

  const attachment = claim.attachments.find((a) => a.id === attachmentId);
  if (!attachment) {
    return jsonNoStore({ error: "Pièce introuvable" }, { status: 404 });
  }

  const dispositionParam = new URL(req.url).searchParams.get("disposition");
  const disposition =
    dispositionParam === "attachment" ? "attachment" : "inline";
  const safeFileName =
    attachment.fileName.replace(/[\r\n"\\;]/g, "").trim().slice(0, 180) ||
    "justificatif";

  if (!attachment.storagePath) {
    return jsonNoStore({ error: "Pièce introuvable" }, { status: 404 });
  }

  try {
    const { buffer, contentType: storageType } =
      await readExpenseAttachmentBuffer(attachment.storagePath, {
        uid: claim.createdByUid,
        claimId: claim.id,
      });
    // Préférer le mimeType enregistré sur la note (plus fiable que les
    // métadonnées Storage si elles ont été perdues / réécrites).
    const contentType =
      attachment.mimeType && attachment.mimeType !== "application/octet-stream"
        ? attachment.mimeType
        : storageType;

    const headers: Record<string, string> = {
      "Content-Type": contentType,
      "Content-Length": String(buffer.byteLength),
      "Content-Disposition": `${disposition}; filename="${safeFileName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    };
    if (disposition === "inline") {
      headers["Content-Security-Policy"] =
        "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:;";
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers,
    });
  } catch {
    return jsonNoStore({ error: "Lecture impossible" }, { status: 500 });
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

  if (
    !canEditExpenseDraft({
      role: auth.session.role,
      uid: auth.session.uid,
      createdByUid: claim.createdByUid,
      status: claim.status,
    })
  ) {
    return jsonNoStore({ error: "Suppression interdite" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonNoStore({ error: "JSON invalide" }, { status: 400 });
  }
  const attachmentId =
    body &&
    typeof body === "object" &&
    typeof (body as { attachmentId?: unknown }).attachmentId === "string"
      ? (body as { attachmentId: string }).attachmentId
      : null;
  if (!attachmentId) {
    return jsonNoStore({ error: "attachmentId requis" }, { status: 400 });
  }

  const attachment = claim.attachments.find((a) => a.id === attachmentId);
  if (!attachment) {
    return jsonNoStore({ error: "Pièce introuvable" }, { status: 404 });
  }

  const updated = await removeExpenseAttachment({
    db: auth.session.db,
    claim,
    attachmentId,
  });
  if (attachment.storagePath) {
    await deleteExpenseAttachmentObject(attachment.storagePath);
  }

  return expenseClaimJson(updated);
}
