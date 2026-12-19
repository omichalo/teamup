import { z } from "zod";
import { EXPENSE_PAYOUT_METHODS } from "@/lib/expenses/types";
import {
  EXPENSE_ADVANCE_REMAINDER_ACTIONS,
  EXPENSE_ADVANCE_STATUSES,
} from "./types";

const moneyCentsSchema = z
  .number()
  .int("Montant invalide")
  .min(1, "Le montant doit être positif")
  .max(10_000_000, "Montant trop élevé");

export const expenseAdvanceRequestSchema = z.object({
  amountCents: moneyCentsSchema,
  purpose: z.string().trim().min(3).max(500),
  beneficiaryDisplayName: z.string().trim().min(2).max(120),
});

export const expenseAdvanceCreateByManagerSchema =
  expenseAdvanceRequestSchema.extend({
    beneficiaryUid: z.string().trim().min(1).max(128),
  });

export const expenseAdvanceRejectSchema = z.object({
  reason: z.string().trim().min(3).max(1000),
});

export const expenseAdvancePayoutSchema = z.object({
  method: z.enum(EXPENSE_PAYOUT_METHODS),
  paidAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide (AAAA-MM-JJ)"),
  reference: z
    .string()
    .trim()
    .max(120)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const expenseAdvanceListQuerySchema = z.object({
  scope: z.enum(["mine", "manage"]).default("mine"),
  status: z
    .string()
    .optional()
    .transform((raw) => {
      if (!raw) {
        return [] as string[];
      }
      return raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    })
    .pipe(z.array(z.enum(EXPENSE_ADVANCE_STATUSES)).max(6)),
});

export const expenseApproveWithAdvancesSchema = z.object({
  remainderAction: z.enum(EXPENSE_ADVANCE_REMAINDER_ACTIONS).optional(),
});

export const expenseBeneficiarySearchSchema = z.object({
  q: z.string().trim().min(1).max(80),
});
