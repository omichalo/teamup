import { z } from "zod";
import { EQUIPMENT_CATEGORY_ID_PATTERN } from "./categories";
import { EQUIPMENT_PARTNER_IDS } from "./partners";
import {
  EQUIPMENT_ORDER_STATUSES,
  EQUIPMENT_PARTNER_MATCHES,
  EQUIPMENT_PAYMENT_METHODS,
  EQUIPMENT_PAYMENT_MODES,
  EQUIPMENT_VARIANT_PROFILES,
} from "./types";

const variantSchema = z.object({
  id: z.string().min(1).max(80),
  thickness: z.string().trim().max(40).nullable(),
  color: z.string().trim().max(40).nullable(),
  size: z.string().trim().max(40).nullable(),
  handle: z.string().trim().max(40).nullable(),
});

export const equipmentProductWriteSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  name: z.string().trim().min(2).max(120),
  category: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(EQUIPMENT_CATEGORY_ID_PATTERN),
  description: z.string().trim().max(800).default(""),
  priceCents: z.number().int().min(0).max(1_000_000).nullable(),
  variants: z.array(variantSchema).min(1).max(40).optional(),
  partner: z
    .object({
      id: z.enum(EQUIPMENT_PARTNER_IDS),
      productRef: z.string().trim().max(80).nullable(),
      sku: z.string().trim().max(40).nullable(),
      url: z.string().trim().url().max(400).nullable(),
      publicPriceCents: z.number().int().min(0).max(1_000_000).nullable(),
    })
    .nullable()
    .optional(),
  supplierUrl: z.string().trim().url().max(400).nullable().optional(),
  supplierRef: z.string().trim().max(80).nullable().optional(),
  supplierSku: z.string().trim().max(40).nullable().optional(),
  publicPriceCents: z.number().int().min(0).max(1_000_000).nullable().optional(),
  tracksStock: z.boolean().optional(),
  active: z.boolean().default(true),
  featured: z.boolean().default(false),
});

export const equipmentStockWriteSchema = z.union([
  z.object({
    mode: z.literal("inbound"),
    productId: z.string().min(1).max(80),
    variantId: z.string().min(1).max(80),
    quantity: z.number().int().min(1).max(10_000),
    reason: z.string().trim().min(2).max(200),
  }),
  z.object({
    mode: z.literal("set").optional(),
    productId: z.string().min(1).max(80),
    variantId: z.string().min(1).max(80),
    available: z.number().int().min(0).max(10_000),
    reason: z.string().trim().min(2).max(200).default("Inventaire"),
  }),
]);

export const equipmentCategoryWriteSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(EQUIPMENT_CATEGORY_ID_PATTERN)
    .optional(),
  label: z.string().trim().min(2).max(60),
  variantProfile: z.enum(EQUIPMENT_VARIANT_PROFILES).default("simple"),
  tracksStockDefault: z.boolean().default(true),
  partnerMatch: z.enum(EQUIPMENT_PARTNER_MATCHES).nullable().default(null),
  archived: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(10_000).optional(),
});

export const equipmentCartItemSchema = z.object({
  productId: z.string().min(1).max(80),
  variantId: z.string().min(1).max(80),
  quantity: z.number().int().min(1).max(20),
});

export const equipmentOrderCreateSchema = z.object({
  items: z.array(equipmentCartItemSchema).min(1).max(40),
  paymentMode: z.enum(EQUIPMENT_PAYMENT_MODES),
  registrationId: z.string().trim().min(1).max(80).nullable().optional(),
  pickupSiteId: z.string().trim().min(1).max(80),
  notes: z.string().trim().max(400).default(""),
});

export const equipmentOrderPatchSchema = z.object({
  status: z.enum(EQUIPMENT_ORDER_STATUSES).optional(),
  takeFromStock: z.boolean().optional(),
  fulfillWaiting: z.boolean().optional(),
  pickupSiteId: z.string().trim().min(1).max(80).optional(),
});

export const equipmentPaymentRecordSchema = z.object({
  method: z.enum(EQUIPMENT_PAYMENT_METHODS),
});

export const equipmentSupplierWriteSchema = z.object({
  partnerId: z.enum(EQUIPMENT_PARTNER_IDS).default("rgsport"),
  notes: z.string().trim().max(400).default(""),
  lines: z
    .array(
      z.object({
        productId: z.string().min(1).max(80),
        variantId: z.string().min(1).max(80),
        name: z.string().trim().min(1).max(120),
        variantLabel: z.string().trim().min(1).max(80),
        quantity: z.number().int().min(1).max(200),
        partnerSku: z.string().trim().max(40).nullable().optional(),
      })
    )
    .min(1)
    .max(80),
});

export const equipmentSupplierPatchSchema = z.object({
  status: z.enum(["draft", "ordered", "received", "cancelled"]),
  orderedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  partnerOrderNumber: z.string().trim().min(1).max(80).optional(),
  receivedLines: z
    .array(
      z.object({
        productId: z.string().min(1).max(80),
        variantId: z.string().min(1).max(80),
        receivedQty: z.number().int().min(0).max(200),
      })
    )
    .max(80)
    .optional(),
});
