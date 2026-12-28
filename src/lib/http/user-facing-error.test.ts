import {
  isAbortError,
  isNetworkError,
  NETWORK_ERROR_MESSAGE,
  requestErrorMessage,
  userFacingErrorMessage,
} from "./user-facing-error";

describe("userFacingErrorMessage", () => {
  it("replaces the browser Failed to fetch message", () => {
    expect(isNetworkError(new TypeError("Failed to fetch"))).toBe(true);
    expect(
      userFacingErrorMessage(new TypeError("Failed to fetch"), "Chargement impossible")
    ).toBe(NETWORK_ERROR_MESSAGE);
  });

  it("keeps a métier error and falls back when the message is empty", () => {
    expect(
      userFacingErrorMessage(new Error("Commande introuvable"), "Chargement impossible")
    ).toBe("Commande introuvable");
    expect(userFacingErrorMessage("nope", "Chargement impossible")).toBe(
      "Chargement impossible"
    );
  });

  it("recognizes an aborted request", () => {
    const aborted = new Error("The operation was aborted.");
    aborted.name = "AbortError";
    expect(isAbortError(aborted)).toBe(true);
    expect(isNetworkError(aborted)).toBe(false);
    expect(requestErrorMessage(aborted, "Chargement impossible")).toBeNull();
  });
});
