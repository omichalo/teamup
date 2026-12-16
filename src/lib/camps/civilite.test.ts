import {
  formatMissingCiviliteMessage,
  isCiviliteComplete,
  missingCiviliteKeys,
} from "./civilite";

describe("civilite", () => {
  it("détecte les champs manquants", () => {
    expect(
      missingCiviliteKeys({
        firstName: "Patrick",
        lastName: "MOINGEON",
        birthDate: "",
        phone: "0674882320",
        email: "",
      })
    ).toEqual(["birthDate", "email"]);
  });

  it("formate un message FR", () => {
    expect(formatMissingCiviliteMessage(["birthDate", "email"])).toBe(
      "Il manque : date de naissance et e-mail"
    );
    expect(isCiviliteComplete({
      firstName: "A",
      lastName: "B",
      birthDate: "2000-01-01",
      phone: "0612345678",
      email: "a@b.fr",
    })).toBe(true);
  });
});
