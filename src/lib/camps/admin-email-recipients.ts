/** Uids admin / secrétaire, éventuellement sans l'auteur de l'inscription. */
export function selectCampAdminRecipientUids(
  uids: readonly string[],
  excludeUid?: string
): string[] {
  const unique = [...new Set(uids)];
  if (!excludeUid) return unique;
  return unique.filter((uid) => uid !== excludeUid);
}
