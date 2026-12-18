import { patchSessionPresence } from "@/lib/attendance/patch-session-presence";
import type { AttendanceRosterPerson, AttendanceSessionPayload } from "@/lib/attendance/types";

function person(
  overrides: Partial<AttendanceRosterPerson> & Pick<AttendanceRosterPerson, "personKey" | "kind">
): AttendanceRosterPerson {
  return {
    firstName: "Ada",
    lastName: "Lovelace",
    displayName: "Ada Lovelace",
    age: null,
    alerts: [],
    present: false,
    addSlotRequested: false,
    ...overrides,
  };
}

function baseSession(
  overrides: Partial<AttendanceSessionPayload> = {}
): AttendanceSessionPayload {
  return {
    date: "2026-12-18",
    slot: {
      slotId: "slot-1",
      label: "Créneau",
      siteId: "site-1",
      siteLabel: "Gymnase",
      weekday: 1,
      startMinutes: 1080,
      endMinutes: 1200,
      highlighted: false,
      enrollmentsClosed: false,
      cancelled: false,
    },
    cancelled: false,
    coachMessage: null,
    roster: [person({ personKey: "enrolled:r1", kind: "enrolled", registrationId: "r1" })],
    extras: [],
    counts: { enrolled: 1, presentEnrolled: 0, walkin: 0, guest: 0 },
    ...overrides,
  };
}

describe("patchSessionPresence", () => {
  it("marks an enrolled player present and bumps the count", () => {
    const next = patchSessionPresence(baseSession(), "enrolled:r1", true);
    expect(next.roster[0]?.present).toBe(true);
    expect(next.counts.presentEnrolled).toBe(1);
    expect(next.roster[0]?.personKey).toBe("enrolled:r1");
  });

  it("unpoints an enrolled player without reordering", () => {
    const session = baseSession({
      roster: [
        person({
          personKey: "enrolled:r1",
          kind: "enrolled",
          registrationId: "r1",
          present: true,
        }),
        person({
          personKey: "enrolled:r2",
          kind: "enrolled",
          registrationId: "r2",
          firstName: "Bob",
          lastName: "Martin",
          displayName: "Bob Martin",
          present: false,
        }),
      ],
      counts: { enrolled: 2, presentEnrolled: 1, walkin: 0, guest: 0 },
    });
    const next = patchSessionPresence(session, "enrolled:r1", false);
    expect(next.roster.map((p) => p.personKey)).toEqual(["enrolled:r1", "enrolled:r2"]);
    expect(next.roster[0]?.present).toBe(false);
    expect(next.counts.presentEnrolled).toBe(0);
  });

  it("removes an extra when unpointing and adjusts walkin count", () => {
    const session = baseSession({
      extras: [
        person({
          personKey: "walkin:r9",
          kind: "walkin",
          registrationId: "r9",
          present: true,
          displayName: "Visiteur",
        }),
      ],
      counts: { enrolled: 1, presentEnrolled: 0, walkin: 1, guest: 0 },
    });
    const next = patchSessionPresence(session, "walkin:r9", false);
    expect(next.extras).toHaveLength(0);
    expect(next.counts.walkin).toBe(0);
  });
});
