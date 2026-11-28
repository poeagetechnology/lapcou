import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { useAuth } from "../../context/AuthContext";
import { db, functions } from "../../lib/firebase";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/input";

type Course = { id: string; name: string; code: string };
type Entry = { id: string; courseId: string; courseName: string; courseCode: string; day: number; start: string; end: string; location: string };
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function Timetable() {
  const { user } = useAuth();
  const canManage = Boolean(user && ["admin", "principal", "hod", "staff"].includes(user.role));
  const isStudent = user?.role === "student";
  const [entries, setEntries] = useState<Entry[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolled, setEnrolled] = useState<string[]>([]);
  const [courseId, setCourseId] = useState("");
  const [day, setDay] = useState("0");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [location, setLocation] = useState("");
  const [entriesLoading, setEntriesLoading] = useState(true);
  const [otherLoading, setOtherLoading] = useState(true);
  const [entriesError, setEntriesError] = useState("");
  const [otherError, setOtherError] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!db || !user?.tenantId) {
      setEntriesLoading(false);
      setEntriesError("Timetable is unavailable. Check your Firebase and institution configuration.");
      return;
    }
    return onSnapshot(query(collection(db, "timetableEntries"), where("tenantId", "==", user.tenantId)), (snapshot) => {
      setEntries(snapshot.docs.map((item) => {
        const data = item.data();
        return { id: item.id, courseId: data.courseId, courseName: data.courseName, courseCode: data.courseCode, day: data.day, start: data.start, end: data.end, location: data.location };
      }));
      setEntriesError("");
      setEntriesLoading(false);
    }, (error) => { setEntriesError(`Unable to load timetable: ${error.message}`); setEntriesLoading(false); });
  }, [user?.tenantId]);

  useEffect(() => {
    if (!db || !user?.tenantId || !user.id || (!canManage && !isStudent)) {
      setOtherLoading(false);
      return;
    }
    if (canManage) {
      return onSnapshot(query(collection(db, "courses"), where("tenantId", "==", user.tenantId)), (snapshot) => {
        setCourses(snapshot.docs.map((item) => ({ id: item.id, name: item.data().name, code: item.data().code })));
        setOtherError("");
        setOtherLoading(false);
      }, (error) => { setOtherError(`Unable to load courses: ${error.message}`); setOtherLoading(false); });
    }
    return onSnapshot(query(collection(db, "enrollments"), where("tenantId", "==", user.tenantId), where("studentId", "==", user.id)), (snapshot) => {
      setEnrolled(snapshot.docs.filter((item) => item.data().status === "active").map((item) => item.data().courseId));
      setOtherError("");
      setOtherLoading(false);
    }, (error) => { setOtherError(`Unable to load enrollments: ${error.message}`); setOtherLoading(false); });
  }, [user?.tenantId, user?.id, canManage, isStudent]);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!functions) { setActionError("Firebase is not configured."); return; }
    setSaving(true);
    setActionError("");
    try {
      await httpsCallable(functions, "createTimetableEntry")({ courseId, day: Number(day), start, end, location });
      setStart("");
      setEnd("");
      setLocation("");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to create timetable entry.");
    } finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Remove this weekly timetable entry?")) return;
    if (!functions) { setActionError("Firebase is not configured."); return; }
    setSaving(true);
    setActionError("");
    try {
      await httpsCallable(functions, "deleteTimetableEntry")({ id });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to remove timetable entry.");
    } finally { setSaving(false); }
  };

  const loading = entriesLoading || otherLoading;
  const error = entriesError || otherError;
  const visible = entries.filter((entry) => canManage || (isStudent && enrolled.includes(entry.courseId)))
    .sort((a, b) => a.day - b.day || a.start.localeCompare(b.start) || a.courseName.localeCompare(b.courseName));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Weekly timetable</h1>
        <p className="mt-1 text-sm text-muted-foreground">Recurring weekly course sessions. Times are shown as entered by your institution.</p>
      </div>
      {canManage && <Card><CardContent className="pt-6">
        <form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
          <h2 className="text-lg font-semibold sm:col-span-2">Add weekly session</h2>
          <label className="text-sm">Course
            <select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3" value={courseId} onChange={(event) => setCourseId(event.target.value)} required>
              <option value="">Select a course</option>
              {courses.map((course) => <option key={course.id} value={course.id}>{course.code} — {course.name}</option>)}
            </select>
          </label>
          <label className="text-sm">Day
            <select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3" value={day} onChange={(event) => setDay(event.target.value)}>
              {days.map((name, index) => <option key={name} value={index}>{name}</option>)}
            </select>
          </label>
          <label className="text-sm">Start time<Input className="mt-1" type="time" value={start} onChange={(event) => setStart(event.target.value)} required /></label>
          <label className="text-sm">End time<Input className="mt-1" type="time" value={end} onChange={(event) => setEnd(event.target.value)} required /></label>
          <label className="text-sm sm:col-span-2">Location<Input className="mt-1" value={location} onChange={(event) => setLocation(event.target.value)} maxLength={160} required /></label>
          <div className="sm:col-span-2"><Button disabled={saving || otherLoading || Boolean(otherError)}>Add session</Button></div>
        </form>
      </CardContent></Card>}
      {[error, actionError].filter(Boolean).map((message) => <p key={message} role="alert" className="text-sm text-destructive">{message}</p>)}
      {loading && <p role="status" className="text-sm text-muted-foreground">Loading timetable...</p>}
      {!loading && !error && visible.length === 0 && <EmptyState title="No timetable available" description={isStudent ? "Sessions for your enrolled courses will appear here." : "Add a weekly session to publish the schedule."} />}
      {!loading && !error && visible.length > 0 && <Card><CardContent className="space-y-3 pt-6">
        {visible.map((entry) => <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3">
          <div>
            <p className="font-medium">{entry.courseCode} — {entry.courseName}</p>
            <p className="text-sm text-muted-foreground">{days[entry.day]} · {entry.start}–{entry.end} · {entry.location}</p>
          </div>
          {canManage && <Button type="button" variant="outline" disabled={saving} onClick={() => remove(entry.id)}>Remove</Button>}
        </div>)}
      </CardContent></Card>}
    </div>
  );
}
