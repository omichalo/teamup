export const NETWORK_ERROR_MESSAGE =
  "Connexion impossible avec le serveur. Réessayez.";

export function isAbortError(error: unknown): boolean {
  return (
    (typeof DOMException !== "undefined" &&
      error instanceof DOMException &&
      error.name === "AbortError") ||
    (error instanceof Error && error.name === "AbortError")
  );
}

export function isNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.trim().toLowerCase();
  return (
    message === "failed to fetch" ||
    message === "load failed" ||
    message.includes("networkerror") ||
    message.includes("network request failed")
  );
}

export function userFacingErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (isNetworkError(error)) return NETWORK_ERROR_MESSAGE;
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}

/** `null` si la requête a été interrompue : ne pas afficher d’erreur. */
export function requestErrorMessage(
  error: unknown,
  fallback: string
): string | null {
  if (isAbortError(error)) return null;
  return userFacingErrorMessage(error, fallback);
}
