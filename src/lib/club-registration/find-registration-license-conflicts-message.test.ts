import {
  formatBlockingLicenseConflictMessage,
  formatBlockingLicenseConflictPublicMessage,
} from "@/lib/club-registration/find-registration-license-conflicts";

describe("formatBlockingLicenseConflictPublicMessage", () => {
  it("n'expose ni nom ni identifiant de dossier", () => {
    const message = formatBlockingLicenseConflictPublicMessage();
    expect(message).toContain("déjà utilisée");
    expect(message).not.toMatch(/dossier existant :/);
  });
});

describe("formatBlockingLicenseConflictMessage", () => {
  it("garde le détail pour le secrétariat", () => {
    const message = formatBlockingLicenseConflictMessage([
      {
        id: "reg-1",
        firstName: "Ada",
        lastName: "Lovelace",
        displayName: "Ada Lovelace",
        status: "submitted",
      },
    ]);
    expect(message).toContain("Ada Lovelace");
    expect(message).toContain("submitted");
  });
});
