const INTERNAL_ORIGIN = "https://internal.invalid";

/**
 * Valide qu'une redirection reste un chemin de l'application.
 * Rejette protocole, //, antislash, et toute URL dont l'origine n'est pas interne.
 */
export function validateInternalRedirect(url: string | null | undefined): string {
  if (!url || typeof url !== "string") {
    return "/";
  }

  const trimmed = url.trim().replace(/[\u0000-\u001F\u007F]/g, "");
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    trimmed.includes("://") ||
    trimmed.includes("..")
  ) {
    return "/";
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed, INTERNAL_ORIGIN);
  } catch {
    return "/";
  }

  if (parsed.origin !== INTERNAL_ORIGIN || parsed.username || parsed.password) {
    return "/";
  }

  const safe = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  if (
    !safe.startsWith("/") ||
    safe.startsWith("//") ||
    safe.includes("\\") ||
    safe.includes("..")
  ) {
    return "/";
  }

  return safe;
}
