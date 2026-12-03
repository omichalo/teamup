const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;

function isUnsafeInternalPath(value: string): boolean {
  return (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    value.includes("://") ||
    value.includes("..") ||
    value.includes("@") ||
    CONTROL_CHARS.test(value) ||
    value.toLowerCase().startsWith("/javascript:") ||
    value.toLowerCase().startsWith("/data:") ||
    value.toLowerCase().startsWith("/vbscript:")
  );
}

/**
 * Valide qu'une URL de redirection est un chemin interne sécurisé.
 * Empêche les open redirects (protocole, //, backslash, encodage, ..).
 *
 * @param url - L'URL à valider
 * @returns L'URL validée (chemin relatif) ou "/" par défaut si invalide
 */
export function validateInternalRedirect(url: string | null | undefined): string {
  if (!url || typeof url !== "string") {
    return "/";
  }

  const trimmed = url.trim();
  if (isUnsafeInternalPath(trimmed)) {
    return "/";
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    return "/";
  }

  if (decoded !== trimmed && isUnsafeInternalPath(decoded)) {
    return "/";
  }

  return trimmed;
}

