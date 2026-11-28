/**
 * Calculate dashboard summaries from the current real-time snapshots.
 * @template { {id: string, dueAt: number | null} } A
 * @template { {courseId: string, day: number, start: string} } S
 * @template { {courseId: string, startsAt: number} } E
 * @param {{enrollments: Array<{courseId: string, status: string}>, attendance: Array<{status: string}>, assignments: A[], submissions: Array<{assignmentId: string}>, sessions: S[], exams: E[]}} data
 * @param {number} now
 * @param {number} today Monday = 0, Sunday = 6.
 */
export function summarizeStudentDashboard(data, now, today) {
  const courseIds = new Set(data.enrollments.filter((item) => item.status === "active").map((item) => item.courseId));
  const submittedIds = new Set(data.submissions.map((item) => item.assignmentId));
  const unsubmitted = data.assignments.filter((item) => !submittedIds.has(item.id))
    .sort((a, b) => (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity));
  const attendanceValue = data.attendance.length
    ? `${((data.attendance.filter((item) => item.status === "present").length / data.attendance.length) * 100).toFixed(1)}%`
    : "—";
  const todaySessions = data.sessions.filter((item) => item.day === today && courseIds.has(item.courseId)).sort((a, b) => a.start.localeCompare(b.start));
  const upcoming = data.exams.filter((item) => item.startsAt >= now && courseIds.has(item.courseId)).sort((a, b) => a.startsAt - b.startsAt);
  return { courseIds, unsubmitted, attendanceValue, todaySessions, upcoming };
}
