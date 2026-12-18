import type { AttendanceSessionPayload } from "@/lib/attendance/types";

/** Optimistic / rollback patch for one person's present flag on a session payload. */
export function patchSessionPresence(
  session: AttendanceSessionPayload,
  personKey: string,
  nextPresent: boolean
): AttendanceSessionPayload {
  const rosterIndex = session.roster.findIndex((person) => person.personKey === personKey);
  if (rosterIndex >= 0) {
    const current = session.roster[rosterIndex];
    if (!current || current.present === nextPresent) {
      return session;
    }
    const roster = session.roster.map((person) =>
      person.personKey === personKey ? { ...person, present: nextPresent } : person
    );
    const delta = nextPresent ? 1 : -1;
    return {
      ...session,
      roster,
      counts: {
        ...session.counts,
        presentEnrolled: Math.max(0, session.counts.presentEnrolled + delta),
      },
    };
  }

  if (!nextPresent) {
    const extra = session.extras.find((person) => person.personKey === personKey);
    if (!extra) {
      return session;
    }
    return {
      ...session,
      extras: session.extras.filter((person) => person.personKey !== personKey),
      counts: {
        ...session.counts,
        walkin:
          extra.kind === "walkin"
            ? Math.max(0, session.counts.walkin - 1)
            : session.counts.walkin,
        guest:
          extra.kind === "guest"
            ? Math.max(0, session.counts.guest - 1)
            : session.counts.guest,
      },
    };
  }

  return session;
}
