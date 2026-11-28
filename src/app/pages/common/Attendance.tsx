import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { useAuth } from "../../context/AuthContext";
import { db, functions } from "../../lib/firebase";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/input";

type AttendanceRecord = {
  id: string;
  studentId: string;
  courseName: string;
  date: string;
  status: "present" | "absent";
};
type Student = { id: string; name: string; email: string };
type Course = { id: string; name: string; code: string };

function today() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function recordsFromSnapshot(snapshot: import("firebase/firestore").QuerySnapshot): AttendanceRecord[] {
  return snapshot.docs.map((item) => {
    const data = item.data();
    return { id: item.id, studentId: data.studentId, courseName: data.courseName, date: data.date, status: data.status };
  });
}

function StudentAttendance({ tenantId, studentId }: { tenantId: string; studentId: string }) {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!db) {
      setLoading(false);
      setError("Firebase is not configured.");
      return;
    }
    return onSnapshot(
      query(collection(db, "attendance"), where("tenantId", "==", tenantId), where("studentId", "==", studentId)),
      (snapshot) => {
        setRecords(recordsFromSnapshot(snapshot).sort((a, b) => b.date.localeCompare(a.date)));
        setError("");
        setLoading(false);
      },
      (snapshotError) => {
        setError(`Unable to load attendance: ${snapshotError.message}`);
        setLoading(false);
      },
    );
  }, [tenantId, studentId]);

  const present = records.filter((record) => record.status === "present").length;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My attendance</h1>
        <p className="mt-1 text-sm text-muted-foreground">Attendance recorded for your enrolled courses.</p>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {loading && <p role="status" className="text-sm text-muted-foreground">Loading attendance...</p>}
      {!loading && !error && records.length === 0 && <EmptyState title="No attendance records" description="Your recorded attendance will appear here." />}
      {!loading && !error && records.length > 0 && (
        <>
          <Card><CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Attendance across recorded course days</p>
            <p className="mt-1 text-2xl font-bold">{((present / records.length) * 100).toFixed(1)}%</p>
            <p className="text-sm text-muted-foreground">{present} present · {records.length - present} absent</p>
          </CardContent></Card>
          <Card><CardContent className="space-y-3 pt-6">
            {records.map((record) => (
              <div key={record.id} className="flex items-center justify-between gap-4 rounded-md border border-border p-3">
                <div><p className="font-medium">{record.courseName}</p><p className="text-sm text-muted-foreground">{record.date}</p></div>
                <span className="text-sm font-medium capitalize">{record.status}</span>
              </div>
            ))}
          </CardContent></Card>
        </>
      )}
    </div>
  );
}

function ManageAttendance({ tenantId }: { tenantId: string }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [enrolled, setEnrolled] = useState<string[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [courseId, setCourseId] = useState("");
  const [date, setDate] = useState(today);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [directoryError, setDirectoryError] = useState("");
  const [coursesError, setCoursesError] = useState("");
  const [rosterError, setRosterError] = useState("");
  const [recordsError, setRecordsError] = useState("");
  const [actionError, setActionError] = useState("");
  const [savingStudent, setSavingStudent] = useState("");

  useEffect(() => {
    if (!db) {
      setCoursesLoading(false);
      setDirectoryLoading(false);
      setCoursesError("Firebase is not configured.");
      return;
    }
    const stopCourses = onSnapshot(query(collection(db, "courses"), where("tenantId", "==", tenantId)), (snapshot) => {
      setCourses(snapshot.docs.map((item) => ({ id: item.id, name: item.data().name, code: item.data().code })));
      setCoursesError("");
      setCoursesLoading(false);
    }, (error) => { setCoursesError(`Unable to load courses: ${error.message}`); setCoursesLoading(false); });
    const stopStudents = onSnapshot(query(collection(db, "users"), where("tenantId", "==", tenantId), where("role", "==", "student")), (snapshot) => {
      setStudents(snapshot.docs.map((item) => ({ id: item.id, name: item.data().name || "", email: item.data().email || "" })));
      setDirectoryError("");
      setDirectoryLoading(false);
    }, (error) => { setDirectoryError(`Unable to load students: ${error.message}`); setDirectoryLoading(false); });
    return () => { stopCourses(); stopStudents(); };
  }, [tenantId]);

  useEffect(() => {
    setEnrolled([]);
    setRosterError("");
    if (!db || !courseId) { setRosterLoading(false); return; }
    setRosterLoading(true);
    return onSnapshot(query(collection(db, "enrollments"), where("tenantId", "==", tenantId), where("courseId", "==", courseId)), (snapshot) => {
      setEnrolled(snapshot.docs.filter((item) => item.data().status === "active").map((item) => item.data().studentId));
      setRosterError("");
      setRosterLoading(false);
    }, (error) => { setRosterError(`Unable to load enrollments: ${error.message}`); setRosterLoading(false); });
  }, [tenantId, courseId]);

  useEffect(() => {
    setRecords([]);
    setRecordsError("");
    if (!db || !courseId || !date) { setRecordsLoading(false); return; }
    setRecordsLoading(true);
    return onSnapshot(query(collection(db, "attendance"), where("tenantId", "==", tenantId), where("courseId", "==", courseId), where("date", "==", date)), (snapshot) => {
      setRecords(recordsFromSnapshot(snapshot));
      setRecordsError("");
      setRecordsLoading(false);
    }, (error) => { setRecordsError(`Unable to load attendance: ${error.message}`); setRecordsLoading(false); });
  }, [tenantId, courseId, date]);

  const mark = async (studentId: string, status: "present" | "absent") => {
    if (!functions) { setActionError("Firebase is not configured."); return; }
    setSavingStudent(studentId);
    setActionError("");
    try {
      await httpsCallable(functions, "recordAttendance")({ courseId, studentId, date, status });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to save attendance.");
    } finally {
      setSavingStudent("");
    }
  };
  const loading = coursesLoading || directoryLoading || rosterLoading || recordsLoading;
  const error = coursesError || directoryError || rosterError || recordsError;
  const roster = students.filter((student) => enrolled.includes(student.id)).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Attendance management</h1>
        <p className="mt-1 text-sm text-muted-foreground">Record one present or absent status per enrolled student, course and date. Select a status again to correct it.</p>
      </div>
      <Card><CardContent className="grid gap-4 pt-6 sm:grid-cols-2">
        <label className="block text-sm">Course
          <select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3" value={courseId} onChange={(event) => { setCourseId(event.target.value); setActionError(""); }}>
            <option value="">Select a course</option>
            {courses.map((course) => <option key={course.id} value={course.id}>{course.code} — {course.name}</option>)}
          </select>
        </label>
        <label className="block text-sm">Date<Input className="mt-1" type="date" value={date} onChange={(event) => { setDate(event.target.value); setActionError(""); }} /></label>
      </CardContent></Card>
      {[error, actionError].filter(Boolean).map((message) => <p key={message} role="alert" className="text-sm text-destructive">{message}</p>)}
      {loading && <p role="status" className="text-sm text-muted-foreground">Loading attendance...</p>}
      {!loading && !error && !courseId && <EmptyState title="Select a course" description="Choose a course and date to record attendance." />}
      {!loading && !error && courseId && !date && <EmptyState title="Select a date" description="Choose a date to record attendance." />}
      {!loading && !error && courseId && date && roster.length === 0 && <EmptyState title="No enrolled students" description="Students must enroll in this course before attendance can be recorded." />}
      {!loading && !error && courseId && date && roster.length > 0 && (
        <Card><CardContent className="space-y-3 pt-6">
          {roster.map((student) => {
            const record = records.find((item) => item.studentId === student.id);
            return <div key={student.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3">
              <div><p className="font-medium">{student.name || student.email || student.id}</p><p className="text-sm text-muted-foreground">{record ? `Recorded: ${record.status}` : "Not recorded"}</p></div>
              <div className="flex gap-2">
                <Button type="button" variant={record?.status === "present" ? "default" : "outline"} disabled={Boolean(savingStudent)} onClick={() => mark(student.id, "present")}>Present</Button>
                <Button type="button" variant={record?.status === "absent" ? "default" : "outline"} disabled={Boolean(savingStudent)} onClick={() => mark(student.id, "absent")}>Absent</Button>
              </div>
            </div>;
          })}
        </CardContent></Card>
      )}
    </div>
  );
}

export function Attendance() {
  const { user } = useAuth();
  if (!user?.tenantId) return <p role="alert">Attendance is unavailable. Check your institution configuration.</p>;
  if (user.role === "student") return <StudentAttendance tenantId={user.tenantId} studentId={user.id} />;
  if (["admin", "principal", "hod", "staff"].includes(user.role)) return <ManageAttendance tenantId={user.tenantId} />;
  return <p role="alert">You do not have access to attendance.</p>;
}
