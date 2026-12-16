import type { Firestore } from "firebase-admin/firestore";
import {
  CAMP_ENROLLMENT_STATUSES,
  CAMP_STAGE_STATUS_LABELS,
  type CampEnrollmentStatus,
  type CampStageStatus,
} from "@/lib/camps/constants";
import {
  formatCampDateLabel,
  formatSessionTimeRange,
} from "@/lib/camps/format";
import {
  getStage,
  listEnrollmentsForRegistration,
  listSessionsForStage,
} from "@/lib/camps/store";
import type { MemberProfileCampEnrollment } from "./types";

function isCampEnrollmentStatus(value: string): value is CampEnrollmentStatus {
  return (CAMP_ENROLLMENT_STATUSES as readonly string[]).includes(value);
}

/**
 * Charge les inscriptions stages d'un adhérent avec libellés stage / créneaux.
 */
export async function listMemberProfileCampEnrollments(
  db: Firestore,
  registrationId: string
): Promise<MemberProfileCampEnrollment[]> {
  const enrollments = await listEnrollmentsForRegistration(db, registrationId, {
    includeCancelled: true,
  });
  if (enrollments.length === 0) return [];

  const stageIds = [...new Set(enrollments.map((e) => e.stageId))];
  const stageEntries = await Promise.all(
    stageIds.map(async (stageId) => {
      const [stage, sessions] = await Promise.all([
        getStage(db, stageId),
        listSessionsForStage(db, stageId),
      ]);
      return [stageId, { stage, sessions }] as const;
    })
  );
  const byStage = new Map(stageEntries);

  const items: MemberProfileCampEnrollment[] = [];
  for (const enrollment of enrollments) {
    const bundle = byStage.get(enrollment.stageId);
    const stage = bundle?.stage;
    if (!stage) continue;

    const sessions = (bundle?.sessions ?? [])
      .filter(
        (session) =>
          enrollment.selectAllSessions ||
          enrollment.sessionIds.includes(session.id)
      )
      .sort((a, b) => {
        const byDate = a.date.localeCompare(b.date);
        if (byDate !== 0) return byDate;
        return a.startMinutes - b.startMinutes;
      })
      .map((session) => ({
        sessionId: session.id,
        date: session.date,
        dateLabel: formatCampDateLabel(session.date),
        timeLabel: formatSessionTimeRange(
          session.startMinutes,
          session.endMinutes
        ),
        label: session.label,
      }));

    const status: CampEnrollmentStatus = isCampEnrollmentStatus(enrollment.status)
      ? enrollment.status
      : "active";

    items.push({
      enrollmentId: enrollment.id,
      stageId: stage.id,
      stageTitle: stage.title,
      stageStatus: stage.status,
      stageStatusLabel: CAMP_STAGE_STATUS_LABELS[stage.status as CampStageStatus],
      status,
      startDate: stage.startDate,
      endDate: stage.endDate,
      dateRangeLabel: `${formatCampDateLabel(stage.startDate)} – ${formatCampDateLabel(stage.endDate)}`,
      selectAllSessions: enrollment.selectAllSessions,
      sessions,
    });
  }

  return items.sort((a, b) => b.startDate.localeCompare(a.startDate));
}
