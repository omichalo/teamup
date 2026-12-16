import {
  campEnrollmentCreateSchema,
  campPersonSchema,
  campSessionCreateSchema,
  campStageCreateSchema,
} from "./schema";

describe("camps schema", () => {
  it("accepte une identité externe avec contrôles adhésion", () => {
    const parsed = campPersonSchema.safeParse({
      firstName: "Léa",
      lastName: "dupont",
      birthDate: "2012-05-03",
      phone: "06 12 34 56 78",
      email: "lea@example.com",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.lastName).toBe("DUPONT");
      expect(parsed.data.phone).toBe("0612345678");
    }
  });

  it("refuse un téléphone hors France", () => {
    const parsed = campPersonSchema.safeParse({
      firstName: "Léa",
      lastName: "Dupont",
      birthDate: "2012-05-03",
      phone: "123",
      email: "lea@example.com",
    });
    expect(parsed.success).toBe(false);
  });

  it("signale les champs vides comme obligatoires (FR)", () => {
    const parsed = campPersonSchema.safeParse({
      firstName: "Léa",
      lastName: "",
      birthDate: "",
      phone: "",
      email: "",
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    const messages = parsed.error.issues.map((i) => i.message);
    expect(messages.some((m) => /anglais|Too small|expected string/i.test(m))).toBe(
      false
    );
    expect(messages).toEqual(
      expect.arrayContaining([
        "Le nom est obligatoire",
        "La date de naissance est obligatoire",
        "Le téléphone est obligatoire",
        "L'e-mail est obligatoire",
      ])
    );
  });

  it("refuse une fin de stage avant le début", () => {
    const parsed = campStageCreateSchema.safeParse({
      title: "Stage printemps",
      startDate: "2026-04-10",
      endDate: "2026-04-01",
    });
    expect(parsed.success).toBe(false);
  });

  it("refuse un créneau avec fin avant début", () => {
    const parsed = campSessionCreateSchema.safeParse({
      date: "2026-04-07",
      startMinutes: 11 * 60,
      endMinutes: 10 * 60,
    });
    expect(parsed.success).toBe(false);
  });

  it("par défaut sélectionne tous les créneaux (selectAllSessions omis)", () => {
    const parsed = campEnrollmentCreateSchema.safeParse({
      kind: "external",
      person: {
        firstName: "Léa",
        lastName: "Dupont",
        birthDate: "2012-05-03",
        phone: "0612345678",
        email: "lea@example.com",
      },
    });
    expect(parsed.success).toBe(true);
  });

  it("exige des créneaux si selectAllSessions=false", () => {
    const parsed = campEnrollmentCreateSchema.safeParse({
      kind: "external",
      selectAllSessions: false,
      person: {
        firstName: "Léa",
        lastName: "Dupont",
        birthDate: "2012-05-03",
        phone: "0612345678",
        email: "lea@example.com",
      },
    });
    expect(parsed.success).toBe(false);
  });

  it("exige registrationId pour un adhérent", () => {
    const parsed = campEnrollmentCreateSchema.safeParse({
      kind: "member",
    });
    expect(parsed.success).toBe(false);
  });
});
