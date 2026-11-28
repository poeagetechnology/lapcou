import { useEffect, useState } from "react";
import { type DocumentData, type QueryDocumentSnapshot } from "firebase/firestore";
import { useNavigate } from "react-router";
import { BookOpen, Calendar, ClipboardCheck, FileText } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTenantRecords, type RecordState } from "../../lib/useTenantRecords";
import { summarizeStudentDashboard } from "../../lib/student-dashboard";
import { KPICard } from "../../components/dashboard/KPICard";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { EmptyState } from "../../components/ui/EmptyState";

type Enrollment = { courseId: string; status: string };
type Attendance = { status: string };
type Assignment = { id: string; title: string; dueAt: number | null };
type Submission = { assignmentId: string };
type Session = { id: string; courseId: string; courseName: string; day: number; start: string; end: string; location: string };
type Exam = { id: string; courseId: string; title: string; courseName: string; startsAt: number; location: string };

const readEnrollment = (item: QueryDocumentSnapshot<DocumentData>): Enrollment => ({ courseId: item.data().courseId, status: item.data().status });
const readAttendance = (item: QueryDocumentSnapshot<DocumentData>): Attendance => ({ status: item.data().status });
const readAssignment = (item: QueryDocumentSnapshot<DocumentData>): Assignment => ({ id: item.id, title: item.data().title, dueAt: item.data().dueAt });
const readSubmission = (item: QueryDocumentSnapshot<DocumentData>): Submission => ({ assignmentId: item.data().assignmentId });
const readSession = (item: QueryDocumentSnapshot<DocumentData>): Session => ({ id: item.id, courseId: item.data().courseId, courseName: item.data().courseName, day: item.data().day, start: item.data().start, end: item.data().end, location: item.data().location });
const readExam = (item: QueryDocumentSnapshot<DocumentData>): Exam => ({ id: item.id, courseId: item.data().courseId, title: item.data().title, courseName: item.data().courseName, startsAt: item.data().startsAt, location: item.data().location });

export function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const tenantId = user?.tenantId;
  const studentId = user?.id || "";
  const enrollments = useTenantRecords("enrollments", tenantId, readEnrollment, "studentId", studentId);
  const attendance = useTenantRecords("attendance", tenantId, readAttendance, "studentId", studentId);
  const assignments = useTenantRecords("assignments", tenantId, readAssignment);
  const submissions = useTenantRecords("assignmentSubmissions", tenantId, readSubmission, "studentId", studentId);
  const sessions = useTenantRecords("timetableEntries", tenantId, readSession);
  const exams = useTenantRecords("exams", tenantId, readExam);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const today = (new Date(now).getDay() + 6) % 7;
  const { courseIds, unsubmitted, attendanceValue, todaySessions, upcoming } = summarizeStudentDashboard({
    enrollments: enrollments.data, attendance: attendance.data, assignments: assignments.data,
    submissions: submissions.data, sessions: sessions.data, exams: exams.data,
  }, now, today);
  const errors = [enrollments.error, attendance.error, assignments.error, submissions.error, sessions.error, exams.error].filter(Boolean);
  const hasData = (state: RecordState<unknown>) => !state.loading && !state.error;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Welcome, {user?.name || "Student"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your live academic overview.</p>
      </div>
      {errors.map((error) => <p key={error} role="alert" className="text-sm text-destructive">{error}</p>)}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
        <KPICard title="Enrolled courses" value={hasData(enrollments) ? courseIds.size : "—"} icon={BookOpen} color="primary" />
        <KPICard title="Attendance" value={hasData(attendance) ? attendanceValue : "—"} icon={ClipboardCheck} color="accent" />
        <KPICard title="Unsubmitted assignments" value={hasData(assignments) && hasData(submissions) ? unsubmitted.length : "—"} icon={FileText} color="warning" />
        <KPICard title="Upcoming exams" value={hasData(enrollments) && hasData(exams) ? upcoming.length : "—"} icon={Calendar} color="secondary" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Today&apos;s schedule</CardTitle></CardHeader><CardContent className="space-y-3">
          {(enrollments.loading || sessions.loading) && <p role="status" className="text-sm text-muted-foreground">Loading schedule...</p>}
          {hasData(enrollments) && hasData(sessions) && todaySessions.length === 0 && <EmptyState title="No sessions today" description="Your enrolled course sessions will appear here." />}
          {hasData(enrollments) && hasData(sessions) && todaySessions.map((item) => <div key={item.id} className="rounded-lg border border-border p-3">
            <p className="font-medium">{item.courseName}</p><p className="text-sm text-muted-foreground">{item.start}–{item.end} · {item.location}</p>
          </div>)}
          <Button type="button" variant="outline" onClick={() => navigate("/student/timetable")}>View timetable</Button>
        </CardContent></Card>
        <Card><CardHeader><CardTitle>Upcoming exams</CardTitle></CardHeader><CardContent className="space-y-3">
          {(enrollments.loading || exams.loading) && <p role="status" className="text-sm text-muted-foreground">Loading exams...</p>}
          {hasData(enrollments) && hasData(exams) && upcoming.length === 0 && <EmptyState title="No upcoming exams" description="Scheduled exams for your courses will appear here." />}
          {hasData(enrollments) && hasData(exams) && upcoming.slice(0, 5).map((exam) => <div key={exam.id} className="rounded-lg border border-border p-3">
            <p className="font-medium">{exam.title} · {exam.courseName}</p><p className="text-sm text-muted-foreground">{new Date(exam.startsAt).toLocaleString()} · {exam.location}</p>
          </div>)}
          <Button type="button" variant="outline" onClick={() => navigate("/student/exams")}>View exams</Button>
        </CardContent></Card>
        <Card><CardHeader><CardTitle>Unsubmitted assignments</CardTitle></CardHeader><CardContent className="space-y-3">
          {(assignments.loading || submissions.loading) && <p role="status" className="text-sm text-muted-foreground">Loading assignments...</p>}
          {hasData(assignments) && hasData(submissions) && unsubmitted.length === 0 && <EmptyState title="No unsubmitted assignments" description="Assignments from your institution will appear here." />}
          {hasData(assignments) && hasData(submissions) && unsubmitted.slice(0, 5).map((item) => <div key={item.id} className="rounded-lg border border-border p-3">
            <p className="font-medium">{item.title}</p><p className="text-sm text-muted-foreground">{item.dueAt == null ? "No due date" : `Due: ${new Date(item.dueAt).toLocaleString()}`}</p>
          </div>)}
          <Button type="button" variant="outline" onClick={() => navigate("/student/assignments")}>View assignments</Button>
        </CardContent></Card>
        <Card><CardHeader><CardTitle>Quick actions</CardTitle></CardHeader><CardContent className="grid grid-cols-2 gap-3">
          <Button type="button" variant="outline" onClick={() => navigate("/student/courses")}>My courses</Button>
          <Button type="button" variant="outline" onClick={() => navigate("/student/attendance")}>Attendance</Button>
          <Button type="button" variant="outline" onClick={() => navigate("/student/assignments")}>Assignments</Button>
          <Button type="button" variant="outline" onClick={() => navigate("/student/exams")}>Exams</Button>
        </CardContent></Card>
      </div>
    </div>
  );
}
