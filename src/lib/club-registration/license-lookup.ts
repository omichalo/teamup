export type FFTTLicenseLookupPlayer = {
  licence: string;
  nom?: string;
  prenom?: string;
  isHomme?: boolean;
  numClub?: string;
  nomClub?: string;
  categorie?: string;
  typeLicence?: string | null;
  /** Code certificat FFTT (C, A, U, N). Absent de la recherche publique. */
  certificat?: string;
  nationalite?: string;
  pointsLicence?: number | null;
};

export type RegistrationLicenseConflictSummary = {
  id: string;
  firstName: string;
  lastName: string;
  displayName: string;
  status: string;
};

/** Compteurs pour le formulaire public ; le staff peut aussi recevoir le détail. */
export type RegistrationLicenseUsageSummary = {
  blockingCount: number;
  warningCount: number;
  blocking?: RegistrationLicenseConflictSummary[];
  warnings?: RegistrationLicenseConflictSummary[];
};

export type FFTTLicenseLookupResult =
  | {
      ok: true;
      found: true;
      player: FFTTLicenseLookupPlayer;
      licenseUsage?: RegistrationLicenseUsageSummary;
    }
  | { ok: true; found: false; licenseUsage?: RegistrationLicenseUsageSummary }
  | { ok: false; error: string };

function asConflictList(
  value: unknown
): RegistrationLicenseConflictSummary[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const conflicts: RegistrationLicenseConflictSummary[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") {
      continue;
    }
    const data = entry as Record<string, unknown>;
    if (typeof data.id !== "string" || data.id.trim() === "") {
      continue;
    }
    conflicts.push({
      id: data.id,
      firstName: typeof data.firstName === "string" ? data.firstName : "",
      lastName: typeof data.lastName === "string" ? data.lastName : "",
      displayName:
        typeof data.displayName === "string" && data.displayName.trim() !== ""
          ? data.displayName
          : "Adhérent",
      status: typeof data.status === "string" ? data.status : "",
    });
  }
  return conflicts;
}

function countFrom(
  explicit: unknown,
  list: RegistrationLicenseConflictSummary[] | undefined
): number {
  if (typeof explicit === "number" && Number.isFinite(explicit) && explicit >= 0) {
    return explicit;
  }
  return list?.length ?? 0;
}

export function normalizeLicenseUsage(
  value: unknown
): RegistrationLicenseUsageSummary | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }
  const data = value as Record<string, unknown>;
  const blocking = asConflictList(data.blocking);
  const warnings = asConflictList(data.warnings);
  return {
    blockingCount: countFrom(data.blockingCount, blocking),
    warningCount: countFrom(data.warningCount, warnings),
    ...(blocking ? { blocking } : {}),
    ...(warnings ? { warnings } : {}),
  };
}

export function serializeLicenseUsage(
  usage: {
    blocking: RegistrationLicenseConflictSummary[];
    warnings: RegistrationLicenseConflictSummary[];
  },
  includeDetails: boolean
): RegistrationLicenseUsageSummary {
  const summary: RegistrationLicenseUsageSummary = {
    blockingCount: usage.blocking.length,
    warningCount: usage.warnings.length,
  };
  if (!includeDetails) {
    return summary;
  }
  return {
    ...summary,
    blocking: usage.blocking,
    warnings: usage.warnings,
  };
}

export function normalizeFFTTLicenseInput(value: string): string {
  return value.replace(/\D/g, "").slice(0, 12);
}

export async function lookupFFTTLicense(
  licence: string,
  options?: { excludeRegistrationId?: string }
): Promise<FFTTLicenseLookupResult> {
  let res: Response;
  try {
    res = await fetch("/api/club/registration/license-lookup", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        licence,
        ...(options?.excludeRegistrationId
          ? { excludeRegistrationId: options.excludeRegistrationId }
          : {}),
      }),
    });
  } catch {
    return {
      ok: false,
      error: "Connexion impossible avec le serveur.",
    };
  }

  let json: unknown = {};
  try {
    json = await res.json();
  } catch {
    /* Réponse non JSON : géré ci-dessous par message générique. */
  }

  if (!res.ok) {
    const body = json as { error?: string; message?: string };
    return {
      ok: false,
      error:
        body.message ||
        body.error ||
        "Impossible de rechercher cette licence pour le moment.",
    };
  }

  const body = json as {
    found?: boolean;
    player?: FFTTLicenseLookupPlayer;
    licenseUsage?: unknown;
  };

  const licenseUsage = normalizeLicenseUsage(body.licenseUsage);

  if (body.found && body.player) {
    return {
      ok: true,
      found: true,
      player: body.player,
      ...(licenseUsage ? { licenseUsage } : {}),
    };
  }

  return {
    ok: true,
    found: false,
    ...(licenseUsage ? { licenseUsage } : {}),
  };
}
