type ZodFlatten = {
  formErrors?: string[];
  fieldErrors?: Record<string, string[] | undefined>;
};

type ZodIssueLike = {
  path?: unknown;
  message?: unknown;
};

const PERSON_FIELD_LABELS: Record<string, string> = {
  firstName: "Prénom",
  lastName: "Nom",
  birthDate: "Date de naissance",
  phone: "Téléphone",
  email: "E-mail",
  registrationId: "Adhérent",
  sessionIds: "Créneaux",
  person: "Identité",
};

function labelForPath(path: string): string {
  const parts = path.split(".");
  const leaf = parts[parts.length - 1] ?? path;
  return PERSON_FIELD_LABELS[leaf] ?? leaf;
}

function pathKey(path: unknown): string {
  if (!Array.isArray(path)) return "";
  return path.filter((p) => typeof p === "string" || typeof p === "number").join(".");
}

/** Messages utilisables en UI à partir d'un `ZodError.flatten()` ou `{ issues }`. */
export function messagesFromZodFlatten(details: unknown): string[] {
  if (!details || typeof details !== "object") return [];
  const raw = details as ZodFlatten & { issues?: ZodIssueLike[] };
  const messages: string[] = [];

  if (Array.isArray(raw.issues)) {
    for (const issue of raw.issues) {
      const msg = typeof issue.message === "string" ? issue.message.trim() : "";
      if (!msg) continue;
      const key = pathKey(issue.path);
      const label = key ? labelForPath(key) : "";
      messages.push(label && !msg.includes(label) ? `${label} : ${msg}` : msg);
    }
    if (messages.length > 0) return messages;
  }

  for (const msg of raw.formErrors ?? []) {
    if (msg.trim()) messages.push(msg.trim());
  }

  for (const [path, errs] of Object.entries(raw.fieldErrors ?? {})) {
    if (!errs?.length) continue;
    const label = labelForPath(path);
    for (const msg of errs) {
      if (!msg.trim()) continue;
      messages.push(msg.includes(label) ? msg : `${label} : ${msg}`);
    }
  }

  return messages;
}

export function summarizeZodFlatten(
  details: unknown,
  fallback = "Données invalides"
): string {
  const messages = messagesFromZodFlatten(details);
  if (messages.length === 0) return fallback;
  return messages.join(" · ");
}

export type CampPersonFieldErrors = Partial<
  Record<"firstName" | "lastName" | "birthDate" | "phone" | "email", string>
>;

export function personFieldErrorsFromZodFlatten(
  details: unknown
): CampPersonFieldErrors {
  if (!details || typeof details !== "object") return {};
  const raw = details as ZodFlatten & { issues?: ZodIssueLike[] };
  const out: CampPersonFieldErrors = {};
  const keys = ["firstName", "lastName", "birthDate", "phone", "email"] as const;

  if (Array.isArray(raw.issues)) {
    for (const issue of raw.issues) {
      const key = pathKey(issue.path);
      const leaf = key.split(".").pop();
      if (!leaf || !keys.includes(leaf as (typeof keys)[number])) continue;
      const msg = typeof issue.message === "string" ? issue.message.trim() : "";
      if (msg && !out[leaf as (typeof keys)[number]]) {
        out[leaf as (typeof keys)[number]] = msg;
      }
    }
    if (Object.keys(out).length > 0) return out;
  }

  const fieldErrors = raw.fieldErrors ?? {};
  for (const key of keys) {
    const nested = fieldErrors[`person.${key}`] ?? fieldErrors[key];
    const msg = nested?.find((m) => m.trim().length > 0);
    if (msg) out[key] = msg;
  }
  return out;
}
