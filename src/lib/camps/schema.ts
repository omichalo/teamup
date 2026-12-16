import { z } from "zod";
import { lastNameFieldSchema } from "@/lib/club-registration/schema-base";
import {
  isValidFrenchPhoneSurface,
  normalizeFrenchPhoneInput,
} from "@/lib/club-registration/phone-fr";
import {
  CAMP_ENROLLMENT_KINDS,
  CAMP_ENROLLMENT_STATUSES,
  CAMP_LABEL_MAX,
  CAMP_STAGE_STATUSES,
  CAMP_TITLE_MAX,
  YMD_RE,
} from "./constants";

/** Date civile : vide → obligatoire ; sinon format AAAA-MM-JJ. */
function requiredYmdSchema(emptyMessage: string) {
  return z
    .string()
    .trim()
    .min(1, emptyMessage)
    .regex(YMD_RE, "Date invalide (AAAA-MM-JJ)");
}

const ymdSchema = requiredYmdSchema("La date est obligatoire");

const minutesSchema = z
  .number()
  .int()
  .min(0, "Horaire invalide")
  .max(24 * 60 - 1, "Horaire invalide");

export const campPersonSchema = z.object({
  firstName: z.string().trim().min(1, "Le prénom est obligatoire").max(120),
  lastName: lastNameFieldSchema,
  birthDate: requiredYmdSchema("La date de naissance est obligatoire"),
  phone: z
    .string()
    .trim()
    .min(1, "Le téléphone est obligatoire")
    .max(40)
    .refine(isValidFrenchPhoneSurface, {
      message:
        "Numéro de téléphone français invalide (10 chiffres commençant par 0, ou format +33).",
    })
    .transform((s) => normalizeFrenchPhoneInput(s)!),
  email: z
    .string()
    .trim()
    .min(1, "L'e-mail est obligatoire")
    .email("Adresse e-mail invalide")
    .max(200),
});

export const campStageCreateSchema = z
  .object({
    title: z.string().trim().min(1, "Le titre est obligatoire").max(CAMP_TITLE_MAX),
    startDate: ymdSchema,
    endDate: ymdSchema,
    status: z.enum(CAMP_STAGE_STATUSES).optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.endDate < data.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "La date de fin doit être après la date de début",
      });
    }
  });

export const campStagePatchSchema = z
  .object({
    title: z.string().trim().min(1).max(CAMP_TITLE_MAX).optional(),
    startDate: ymdSchema.optional(),
    endDate: ymdSchema.optional(),
    status: z.enum(CAMP_STAGE_STATUSES).optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.endDate && data.endDate < data.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "La date de fin doit être après la date de début",
      });
    }
  });

export const campSessionCreateSchema = z
  .object({
    date: ymdSchema,
    startMinutes: minutesSchema,
    endMinutes: minutesSchema,
    label: z.string().trim().max(CAMP_LABEL_MAX).optional(),
    sortOrder: z.number().int().min(0).max(9999).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.endMinutes <= data.startMinutes) {
      ctx.addIssue({
        code: "custom",
        path: ["endMinutes"],
        message: "L'heure de fin doit être après l'heure de début",
      });
    }
  });

export const campSessionPatchSchema = z
  .object({
    date: ymdSchema.optional(),
    startMinutes: minutesSchema.optional(),
    endMinutes: minutesSchema.optional(),
    label: z.string().trim().max(CAMP_LABEL_MAX).optional(),
    sortOrder: z.number().int().min(0).max(9999).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.startMinutes != null &&
      data.endMinutes != null &&
      data.endMinutes <= data.startMinutes
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endMinutes"],
        message: "L'heure de fin doit être après l'heure de début",
      });
    }
  });

export const campEnrollmentCreateSchema = z
  .object({
    kind: z.enum(CAMP_ENROLLMENT_KINDS),
    registrationId: z.string().trim().min(1).max(120).optional(),
    person: campPersonSchema.optional(),
    selectAllSessions: z.boolean().optional(),
    sessionIds: z.array(z.string().trim().min(1).max(120)).max(100).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.kind === "member" && !data.registrationId) {
      ctx.addIssue({
        code: "custom",
        path: ["registrationId"],
        message: "Adhérent requis",
      });
    }
    if (data.kind === "external" && !data.person) {
      ctx.addIssue({
        code: "custom",
        path: ["person"],
        message: "Identité requise pour un extérieur",
      });
    }
    const selectAll = data.selectAllSessions !== false;
    if (!selectAll && (!data.sessionIds || data.sessionIds.length === 0)) {
      ctx.addIssue({
        code: "custom",
        path: ["sessionIds"],
        message: "Sélectionnez au moins un créneau",
      });
    }
  });

export const campEnrollmentPatchSchema = z
  .object({
    person: campPersonSchema.optional(),
    selectAllSessions: z.boolean().optional(),
    sessionIds: z.array(z.string().trim().min(1).max(120)).max(100).optional(),
    status: z.enum(CAMP_ENROLLMENT_STATUSES).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.selectAllSessions === false) {
      if (!data.sessionIds || data.sessionIds.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["sessionIds"],
          message: "Sélectionnez au moins un créneau",
        });
      }
    }
  });

export const campAttendanceMarkBodySchema = z.object({
  sessionId: z.string().trim().min(1).max(120),
  enrollmentId: z.string().trim().min(1).max(120),
});

export const campMemberSearchQuerySchema = z.object({
  q: z.string().trim().min(2, "Saisissez au moins 2 caractères").max(80),
});
