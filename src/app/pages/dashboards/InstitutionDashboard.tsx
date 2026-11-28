import { useEffect, useState } from "react";
import { type DocumentData, type QueryDocumentSnapshot } from "firebase/firestore";
import { useNavigate } from "react-router";
import { BookOpen, Calendar, FileText, Users } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTenantRecords, type RecordState } from "../../lib/useTenantRecords";
import { KPICard } from "../../components/dashboard/KPICard";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { EmptyState } from "../../components/ui/EmptyState";

type Session = { id: string; courseName: string; day: number; start: string; end: string; location: string };
type Exam = { id: string; title: string; courseName: string; startsAt: number; location: string };

const readCount = () => true;
const readSession = (item: QueryDocumentSnapshot<DocumentData>): Session => ({ id: item.id, courseName: item.data().courseName, day: item.data().day, start: item.data().start, end: item.data().end, location: item.data().location });
const readExam = (item: QueryDocumentSnapshot<DocumentData>): Exam => ({ id: item.id, title: item.data().title, courseName: item.data().courseName, startsAt: item.data().startsAt, location: item.data().location });
const hasData = (state: RecordState<unknown>) => !state.loading && !state.error;

export function InstitutionDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const tenantId = user?.tenantId;
  const students = useTenantRecords("users", tenantId, readCount, "role", "student");
  const courses = useTenantRecords("courses", tenantId, readCount);
  const assignments = useTenantRecords("assignments", tenantId, readCount);
  const sessions = useTenantRecords("timetableEntries", tenantId, readSession);
  const exams = useTenantRecords("exams", tenantId, readExam);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const today = (new Date(now).getDay() + 6) % 7;
  const todaySessions = sessions.data.filter((session) => session.day === today).sort((a, b) => a.start.localeCompare(b.start));
  const upcoming = exams.data.filter((exam) => exam.startsAt >= now).sort((a, b) => a.startsAt - b.startsAt);
  const errors = [students.error, courses.error, assignments.error, sessions.error, exams.error].filter(Boolean);
  const base = `/${user?.role}`;

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold">Institution overview</h1>
      <p className="mt-1 text-sm text-muted-foreground">Live institution-wide records. Course and timetable totals are not filtered by instructor or department.</p></div>
    {errors.map((error) => <p key={error} role="alert" className="text-sm text-destructive">{error}</p>)}
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
      <KPICard title="Registered students" value={hasData(students) ? students.data.length : "—"} icon={Users} color="primary" />
      <KPICard title="Courses" value={hasData(courses) ? courses.data.length : "—"} icon={BookOpen} color="secondary" />
      <KPICard title="Assignments" value={hasData(assignments) ? assignments.data.length : "—"} icon={FileText} color="warning" />
      <KPICard title="Upcoming exams" value={hasData(exams) ? upcoming.length : "—"} icon={Calendar} color="accent" />
    </div>
    <div className="grid gap-5 lg:grid-cols-2">
      <Card><CardHeader><CardTitle>Today&apos;s institution schedule</CardTitle></CardHeader><CardContent className="space-y-3">
        {sessions.loading && <p role="status" className="text-sm text-muted-foreground">Loading schedule...</p>}
        {hasData(sessions) && todaySessions.length === 0 && <EmptyState title="No sessions today" description="Weekly course sessions will appear here." />}
        {hasData(sessions) && todaySessions.slice(0, 5).map((item) => <div key={item.id} className="rounded-lg border border-border p-3">
          <p className="font-medium">{item.courseName}</p><p className="text-sm text-muted-foreground">{item.start}–{item.end} · {item.location}</p>
        </div>)}
        <Button type="button" variant="outline" onClick={() => navigate(`${base}/timetable`)}>Manage timetable</Button>
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Upcoming exams</CardTitle></CardHeader><CardContent className="space-y-3">
        {exams.loading && <p role="status" className="text-sm text-muted-foreground">Loading exams...</p>}
        {hasData(exams) && upcoming.length === 0 && <EmptyState title="No upcoming exams" description="Scheduled exams will appear here." />}
        {hasData(exams) && upcoming.slice(0, 5).map((exam) => <div key={exam.id} className="rounded-lg border border-border p-3">
          <p className="font-medium">{exam.title} · {exam.courseName}</p><p className="text-sm text-muted-foreground">{new Date(exam.startsAt).toLocaleString()} · {exam.location}</p>
        </div>)}
        <Button type="button" variant="outline" onClick={() => navigate(`${base}/exams`)}>Manage exams</Button>
      </CardContent></Card>
      <Card className="lg:col-span-2"><CardHeader><CardTitle>Quick actions</CardTitle></CardHeader><CardContent className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Button type="button" variant="outline" onClick={() => navigate(`${base}/students`)}>Students</Button>
        <Button type="button" variant="outline" onClick={() => navigate(`${base}/courses`)}>Courses</Button>
        <Button type="button" variant="outline" onClick={() => navigate(`${base}/attendance`)}>Attendance</Button>
        <Button type="button" variant="outline" onClick={() => navigate(`${base}/assignments`)}>Assignments</Button>
      </CardContent></Card>
    </div>
  </div>;
}
