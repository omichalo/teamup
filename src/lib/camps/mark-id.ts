export function buildCampAttendanceMarkId(
  sessionId: string,
  enrollmentId: string
): string {
  return `${sessionId}__${enrollmentId}`;
}
