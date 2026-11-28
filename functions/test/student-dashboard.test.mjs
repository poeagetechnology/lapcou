import { test } from "node:test";
import assert from "node:assert/strict";
import { summarizeStudentDashboard } from "../../src/app/lib/student-dashboard.js";

test("summarizes only active courses and unsubmitted work", () => {
  const result = summarizeStudentDashboard({
    enrollments: [{ courseId: "a", status: "active" }, { courseId: "b", status: "inactive" }],
    attendance: [{ status: "present" }, { status: "absent" }],
    assignments: [{ id: "submitted", dueAt: null }, { id: "open", dueAt: null }, { id: "overdue", dueAt: 50 }],
    submissions: [{ assignmentId: "submitted" }],
    sessions: [{ courseId: "a", day: 1, start: "10:00" }, { courseId: "b", day: 1, start: "09:00" }, { courseId: "a", day: 2, start: "09:00" }],
    exams: [{ courseId: "a", startsAt: 101 }, { courseId: "a", startsAt: 99 }, { courseId: "b", startsAt: 102 }],
  }, 100, 1);
  assert.equal(result.courseIds.size, 1);
  assert.equal(result.attendanceValue, "50.0%");
  assert.deepEqual(result.unsubmitted.map((item) => item.id), ["overdue", "open"]);
  assert.equal(result.todaySessions.length, 1);
  assert.deepEqual(result.upcoming.map((item) => item.startsAt), [101]);
});

test("does not invent attendance when there are no records", () => {
  const result = summarizeStudentDashboard({ enrollments: [], attendance: [], assignments: [], submissions: [], sessions: [], exams: [] }, 100, 0);
  assert.equal(result.attendanceValue, "—");
  assert.equal(result.courseIds.size, 0);
});
