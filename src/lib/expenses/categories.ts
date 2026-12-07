import type { ExpenseCategory } from "./types";

export function expenseCategoryLabel(category: ExpenseCategory): string {
  switch (category) {
    case "transport":
      return "Transport";
    case "repas":
      return "Repas";
    case "hebergement":
      return "Hébergement";
    case "materiel":
      return "Matériel";
    case "affranchissement":
      return "Affranchissement";
    case "autre":
      return "Autre";
  }
}

/** Comptes Sage charges (à confirmer sur le plan du club). */
export const EXPENSE_CATEGORY_SAGE_ACCOUNT: Record<ExpenseCategory, string> = {
  transport: "625100",
  repas: "625600",
  hebergement: "625700",
  materiel: "606300",
  affranchissement: "626000",
  autre: "628800",
};

export const EXPENSE_PAYABLE_ACCOUNT = "467300";
