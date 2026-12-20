import { selectCampAdminRecipientUids } from "./admin-email-recipients";

describe("selectCampAdminRecipientUids", () => {
  it("déduplique les uids admin et secrétaire", () => {
    expect(selectCampAdminRecipientUids(["admin-1", "sec-1", "admin-1"])).toEqual([
      "admin-1",
      "sec-1",
    ]);
  });

  it("retire l'auteur de la saisie", () => {
    expect(
      selectCampAdminRecipientUids(["admin-1", "sec-1", "sec-2"], "sec-1")
    ).toEqual(["admin-1", "sec-2"]);
  });

  it("laisse la liste vide si l'auteur était le seul destinataire", () => {
    expect(selectCampAdminRecipientUids(["sec-1"], "sec-1")).toEqual([]);
  });

  it("conserve tous les destinataires si l'auteur n'en fait pas partie", () => {
    expect(
      selectCampAdminRecipientUids(["admin-1", "sec-1"], "coach-1")
    ).toEqual(["admin-1", "sec-1"]);
  });
});
