import { z } from "zod";
import { EXPENSE_ATTACHMENT_MAX_PER_LINE } from "./constants";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_PAYOUT_METHODS,
  EXPENSE_STATUSES,
} from "./types";

const moneyCentsSchema = z
  .number()
  .int("Montant invalide")
  .min(0, "Montant négatif interdit")
  .max(10_000_000, "Montant trop élevé");

export const expenseLineInputSchema = z
  .object({
    id: z.string().min(1).max(64).optional(),
    spentOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide (AAAA-MM-JJ)"),
    category: z.enum(EXPENSE_CATEGORIES),
    label: z.string().trim().min(2).max(200),
    // V1 UI saisit le TTC ; HT/TVA restent pour compat schéma (HT=TTC, TVA=0).
    amountHtCents: moneyCentsSchema,
    vatCents: moneyCentsSchema,
    amountTtcCents: moneyCentsSchema,
    attachmentIds: z
      .array(z.string().min(1).max(64))
      .max(EXPENSE_ATTACHMENT_MAX_PER_LINE)
      .default([]),
  })
  .superRefine((line, ctx) => {
    if (line.amountTtcCents !== line.amountHtCents + line.vatCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "TTC doit être égal à HT + TVA",
        path: ["amountTtcCents"],
      });
    }
    if (line.amountTtcCents <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Le montant TTC doit être positif",
        path: ["amountTtcCents"],
      });
    }
  });

export const expenseClaimWriteSchema = z.object({
  submitterDisplayName: z.string().trim().min(2).max(120),
  mission: z.string().trim().min(3).max(500),
  location: z.string().trim().min(2).max(200),
  payoutMethodPreferred: z.enum(EXPENSE_PAYOUT_METHODS),
  payoutNote: z
    .string()
    .trim()
    .max(300)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  lines: z.array(expenseLineInputSchema).min(1).max(50),
});

export const expenseSubmitSchema = z.object({
  attested: z.literal(true),
});

export const expenseRejectSchema = z.object({
  reason: z.string().trim().min(3).max(1000),
});

export const expenseMarkReimbursedSchema = z.object({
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

export const expenseListQuerySchema = z.object({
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
    .pipe(z.array(z.enum(EXPENSE_STATUSES)).max(5)),
  q: z.string().trim().max(120).optional(),
  category: z.enum(EXPENSE_CATEGORIES).optional(),
  payoutMethod: z.enum(EXPENSE_PAYOUT_METHODS).optional(),
  minTtcCents: z.coerce.number().int().min(0).optional(),
  maxTtcCents: z.coerce.number().int().min(0).optional(),
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export type ExpenseClaimWriteInput = z.infer<typeof expenseClaimWriteSchema>;
export type ExpenseLineInput = z.infer<typeof expenseLineInputSchema>;
