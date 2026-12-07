import type {
  ExpenseCategory,
  ExpenseClaim,
  ExpensePayoutMethod,
} from "@/lib/expenses/types";
import { isUsableCivilName, normalizeCivilName } from "@/lib/expenses/civil-name";

function newLineId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `line_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export type ExpenseLineFormState = {
  id: string;
  spentOn: string;
  /** Vide tant que l'utilisateur n'a pas choisi (obligatoire). */
  category: ExpenseCategory | "";
  label: string;
  /** Montant déboursé (TTC). La TVA n'est pas saisie en V1. */
  amountTtcEuros: string;
  attachmentIds: string[];
};

export type ExpenseFormState = {
  submitterDisplayName: string;
  mission: string;
  location: string;
  /** Vide tant que l'utilisateur n'a pas choisi (obligatoire). */
  payoutMethodPreferred: ExpensePayoutMethod | "";
  payoutNote: string;
  lines: ExpenseLineFormState[];
};

export function emptyExpenseLine(): ExpenseLineFormState {
  return {
    id: newLineId(),
    spentOn: new Date().toISOString().slice(0, 10),
    category: "",
    label: "",
    amountTtcEuros: "",
    attachmentIds: [],
  };
}

export function formFromClaim(claim: ExpenseClaim): ExpenseFormState {
  return {
    submitterDisplayName: claim.submitterDisplayName,
    mission: claim.mission,
    location: claim.location,
    payoutMethodPreferred: claim.payoutMethodPreferred,
    payoutNote: claim.payoutNote ?? "",
    lines: claim.lines.map((line) => ({
      id: line.id,
      spentOn: line.spentOn,
      category: line.category,
      label: line.label,
      amountTtcEuros: (line.amountTtcCents / 100).toFixed(2),
      attachmentIds: [...line.attachmentIds],
    })),
  };
}

function eurosToCents(raw: string): number {
  const normalized = raw.trim().replace(",", ".");
  if (normalized.length === 0) {
    return Number.NaN;
  }
  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value) || value < 0) {
    return Number.NaN;
  }
  return Math.round(value * 100);
}

export function formToWritePayload(form: ExpenseFormState) {
  const lines = form.lines.map((line) => {
    const amountTtcCents = eurosToCents(line.amountTtcEuros);
    if (!line.category) {
      throw new Error("Choisissez une catégorie pour chaque ligne");
    }
    if (!form.payoutMethodPreferred) {
      throw new Error("Choisissez un mode de remboursement");
    }
    return {
      id: line.id,
      spentOn: line.spentOn,
      category: line.category,
      label: line.label.trim(),
      // TVA non gérée en V1 : on stocke le TTC et HT = TTC, TVA = 0.
      amountHtCents: amountTtcCents,
      vatCents: 0,
      amountTtcCents,
      attachmentIds: line.attachmentIds,
    };
  });
  if (!form.payoutMethodPreferred) {
    throw new Error("Choisissez un mode de remboursement");
  }
  return {
    submitterDisplayName: form.submitterDisplayName.trim(),
    mission: form.mission.trim(),
    location: form.location.trim(),
    payoutMethodPreferred: form.payoutMethodPreferred,
    payoutNote: form.payoutNote.trim() || null,
    lines,
  };
}

/** Validation UX avant appel API (brouillon ou soumission). */
export function validateExpenseForm(
  form: ExpenseFormState,
  options?: { requireAttachments?: boolean; requireAttestation?: boolean; attested?: boolean }
): string | null {
  const name = normalizeCivilName(form.submitterDisplayName);
  if (!isUsableCivilName(name)) {
    return "Indiquez votre nom et prénom complets.";
  }
  if (form.mission.trim().length < 3) {
    return "Indiquez l'objet / la mission (au moins 3 caractères).";
  }
  if (form.location.trim().length < 2) {
    return "Indiquez le lieu.";
  }
  if (!form.payoutMethodPreferred) {
    return "Choisissez un mode de remboursement.";
  }
  if (form.lines.length === 0) {
    return "Ajoutez au moins une ligne de dépense.";
  }

  for (let i = 0; i < form.lines.length; i += 1) {
    const line = form.lines[i];
    const n = i + 1;
    if (!line.spentOn) {
      return `Ligne ${n} : la date est obligatoire.`;
    }
    if (!line.category) {
      return `Ligne ${n} : choisissez une catégorie.`;
    }
    if (line.label.trim().length < 2) {
      return `Ligne ${n} : indiquez un libellé.`;
    }
    const ttc = eurosToCents(line.amountTtcEuros);
    if (Number.isNaN(ttc)) {
      return `Ligne ${n} : montant TTC invalide.`;
    }
    if (ttc <= 0) {
      return `Ligne ${n} : le montant TTC doit être positif.`;
    }
    if (options?.requireAttachments && line.attachmentIds.length === 0) {
      return `Ligne ${n} : joignez un justificatif (photo ou PDF).`;
    }
  }

  if (options?.requireAttestation && !options.attested) {
    return "Cochez l'attestation sur l'honneur avant de soumettre.";
  }

  return null;
}
