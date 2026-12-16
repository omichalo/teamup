import type { CampMemberSearchHit } from "./types";

export type CiviliteFieldKey =
  | "firstName"
  | "lastName"
  | "birthDate"
  | "phone"
  | "email";

const CIVILITE_LABELS: Record<CiviliteFieldKey, string> = {
  firstName: "prénom",
  lastName: "nom",
  birthDate: "date de naissance",
  phone: "téléphone",
  email: "e-mail",
};

export function missingCiviliteKeys(person: {
  firstName?: string;
  lastName?: string;
  birthDate?: string;
  phone?: string;
  email?: string;
}): CiviliteFieldKey[] {
  const missing: CiviliteFieldKey[] = [];
  if (!(person.firstName ?? "").trim()) missing.push("firstName");
  if (!(person.lastName ?? "").trim()) missing.push("lastName");
  if (!(person.birthDate ?? "").trim()) missing.push("birthDate");
  if (!(person.phone ?? "").trim()) missing.push("phone");
  if (!(person.email ?? "").trim()) missing.push("email");
  return missing;
}

export function isCiviliteComplete(person: {
  firstName?: string;
  lastName?: string;
  birthDate?: string;
  phone?: string;
  email?: string;
}): boolean {
  return missingCiviliteKeys(person).length === 0;
}

export function formatMissingCiviliteMessage(missing: CiviliteFieldKey[]): string {
  if (missing.length === 0) return "";
  const labels = missing.map((key) => CIVILITE_LABELS[key]);
  if (labels.length === 1) return `Il manque : ${labels[0]}`;
  const head = labels.slice(0, -1).join(", ");
  const tail = labels[labels.length - 1];
  return `Il manque : ${head} et ${tail}`;
}

export function memberHitNeedsCiviliteCompletion(hit: CampMemberSearchHit): boolean {
  return !isCiviliteComplete(hit);
}
