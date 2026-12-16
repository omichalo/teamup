import {
  personFieldErrorsFromZodFlatten,
  summarizeZodFlatten,
} from "./format-validation-errors";
import { campPersonSchema } from "./schema";

describe("format-validation-errors", () => {
  it("résume les erreurs téléphone et e-mail", () => {
    const parsed = campPersonSchema.safeParse({
      firstName: "Léa",
      lastName: "Dupont",
      birthDate: "2012-05-03",
      phone: "123",
      email: "pas-un-email",
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    const details = {
      ...parsed.error.flatten(),
      issues: parsed.error.issues,
    };
    const summary = summarizeZodFlatten(details);
    expect(summary).not.toBe("Données invalides");
    expect(summary.toLowerCase()).toMatch(/téléphone|e-mail|email/);
  });

  it("mappe les erreurs par champ", () => {
    const parsed = campPersonSchema.safeParse({
      firstName: "",
      lastName: "Dupont",
      birthDate: "bad",
      phone: "0612345678",
      email: "lea@example.com",
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    const fields = personFieldErrorsFromZodFlatten({
      issues: parsed.error.issues,
    });
    expect(fields.firstName).toBe("Le prénom est obligatoire");
    expect(fields.birthDate).toBe("Date invalide (AAAA-MM-JJ)");
  });

  it("distingue date vide et date mal formée", () => {
    const empty = campPersonSchema.safeParse({
      firstName: "Léa",
      lastName: "Dupont",
      birthDate: "",
      phone: "0612345678",
      email: "lea@example.com",
    });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(
        empty.error.issues.find((i) => i.path.includes("birthDate"))?.message
      ).toBe("La date de naissance est obligatoire");
    }

    const bad = campPersonSchema.safeParse({
      firstName: "Léa",
      lastName: "Dupont",
      birthDate: "32/13/2020",
      phone: "0612345678",
      email: "lea@example.com",
    });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      expect(
        bad.error.issues.find((i) => i.path.includes("birthDate"))?.message
      ).toBe("Date invalide (AAAA-MM-JJ)");
    }
  });
});
