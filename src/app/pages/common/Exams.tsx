import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { useAuth } from "../../context/AuthContext";
import { db, functions } from "../../lib/firebase";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/input";

type Exam = { id: string; courseId: string; courseName: string; courseCode: string; title: string; location: string; startsAt: number; maxMarks: number };
type Result = { id: string; examId: string; studentId: string; marks: number };
type Course = { id: string; name: string; code: string };
type Student = { id: string; name: string; email: string };

export function Exams() {
  const { user } = useAuth();
  const canManage = Boolean(user && ["admin", "principal", "hod", "staff"].includes(user.role));
  const isStudent = user?.role === "student";
  const [exams, setExams] = useState<Exam[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [enrolled, setEnrolled] = useState<string[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [location, setLocation] = useState("");
  const [maxMarks, setMaxMarks] = useState("");
  const [examId, setExamId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [marks, setMarks] = useState("");
  const [examsLoading, setExamsLoading] = useState(true);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [enrolledLoading, setEnrolledLoading] = useState(true);
  const [resultsLoading, setResultsLoading] = useState(true);
  const [examsError, setExamsError] = useState("");
  const [coursesError, setCoursesError] = useState("");
  const [studentsError, setStudentsError] = useState("");
  const [enrolledError, setEnrolledError] = useState("");
  const [resultsError, setResultsError] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);
  const selectedExam = exams.find((exam) => exam.id === examId);
  const selectedCourseId = selectedExam?.courseId ?? "";

  useEffect(() => {
    if (!db || !user?.tenantId) {
      setExamsLoading(false);
      setExamsError("Exams are unavailable. Check your Firebase and institution configuration.");
      return;
    }
    return onSnapshot(query(collection(db, "exams"), where("tenantId", "==", user.tenantId)), (snapshot) => {
      setExams(snapshot.docs.map((item) => {
        const data = item.data();
        return { id: item.id, courseId: data.courseId, courseName: data.courseName, courseCode: data.courseCode, title: data.title, location: data.location, startsAt: data.startsAt, maxMarks: data.maxMarks };
      }));
      setExamsError("");
      setExamsLoading(false);
    }, (error) => { setExamsError(`Unable to load exams: ${error.message}`); setExamsLoading(false); });
  }, [user?.tenantId]);

  useEffect(() => {
    if (!db || !user?.tenantId || !canManage) { setCoursesLoading(false); setStudentsLoading(false); return; }
    const stopCourses = onSnapshot(query(collection(db, "courses"), where("tenantId", "==", user.tenantId)), (snapshot) => {
      setCourses(snapshot.docs.map((item) => ({ id: item.id, name: item.data().name, code: item.data().code })));
      setCoursesError("");
      setCoursesLoading(false);
    }, (error) => { setCoursesError(`Unable to load courses: ${error.message}`); setCoursesLoading(false); });
    const stopStudents = onSnapshot(query(collection(db, "users"), where("tenantId", "==", user.tenantId), where("role", "==", "student")), (snapshot) => {
      setStudents(snapshot.docs.map((item) => ({ id: item.id, name: item.data().name || "", email: item.data().email || "" })));
      setStudentsError("");
      setStudentsLoading(false);
    }, (error) => { setStudentsError(`Unable to load students: ${error.message}`); setStudentsLoading(false); });
    return () => { stopCourses(); stopStudents(); };
  }, [user?.tenantId, canManage]);

  useEffect(() => {
    setEnrolled([]);
    setEnrolledError("");
    if (!db || !user?.tenantId || !user.id || (!isStudent && (!canManage || !selectedCourseId))) {
      setEnrolledLoading(false);
      return;
    }
    setEnrolledLoading(true);
    const q = isStudent
      ? query(collection(db, "enrollments"), where("tenantId", "==", user.tenantId), where("studentId", "==", user.id))
      : query(collection(db, "enrollments"), where("tenantId", "==", user.tenantId), where("courseId", "==", selectedCourseId));
    return onSnapshot(q, (snapshot) => {
      setEnrolled(snapshot.docs.filter((item) => item.data().status === "active").map((item) => isStudent ? item.data().courseId : item.data().studentId));
      setEnrolledError("");
      setEnrolledLoading(false);
    }, (error) => { setEnrolledError(`Unable to load enrollments: ${error.message}`); setEnrolledLoading(false); });
  }, [user?.tenantId, user?.id, isStudent, canManage, selectedCourseId]);

  useEffect(() => {
    setResults([]);
    setResultsError("");
    if (!db || !user?.tenantId || !user.id || (!isStudent && (!canManage || !examId))) {
      setResultsLoading(false);
      return;
    }
    setResultsLoading(true);
    const q = isStudent
      ? query(collection(db, "examResults"), where("tenantId", "==", user.tenantId), where("studentId", "==", user.id))
      : query(collection(db, "examResults"), where("tenantId", "==", user.tenantId), where("examId", "==", examId));
    return onSnapshot(q, (snapshot) => {
      setResults(snapshot.docs.map((item) => ({ id: item.id, examId: item.data().examId, studentId: item.data().studentId, marks: item.data().marks })));
      setResultsError("");
      setResultsLoading(false);
    }, (error) => { setResultsError(`Unable to load results: ${error.message}`); setResultsLoading(false); });
  }, [user?.tenantId, user?.id, isStudent, canManage, examId]);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!functions) { setActionError("Firebase is not configured."); return; }
    setSaving(true);
    setActionError("");
    try {
      await httpsCallable(functions, "createExam")({ courseId, title, startsAt: new Date(startsAt).getTime(), location, maxMarks: Number(maxMarks) });
      setTitle(""); setStartsAt(""); setLocation(""); setMaxMarks("");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to create exam.");
    } finally { setSaving(false); }
  };
  const grade = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!functions) { setActionError("Firebase is not configured."); return; }
    setSaving(true);
    setActionError("");
    try {
      await httpsCallable(functions, "recordExamResult")({ examId, studentId, marks: Number(marks) });
      setMarks("");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to save result.");
    } finally { setSaving(false); }
  };

  const error = examsError || coursesError || studentsError || enrolledError || resultsError;
  const loading = examsLoading || coursesLoading || studentsLoading || enrolledLoading || resultsLoading;
  const visible = exams.filter((exam) => canManage || (isStudent && enrolled.includes(exam.courseId)))
    .sort((a, b) => a.startsAt - b.startsAt);
  const roster = students.filter((student) => enrolled.includes(student.id)).sort((a, b) => a.name.localeCompare(b.name));
  const canShowExams = !examsLoading && !examsError
    && (canManage || (isStudent && !enrolledLoading && !enrolledError && !resultsLoading && !resultsError));

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold">Exams and results</h1>
      <p className="mt-1 text-sm text-muted-foreground">Exam schedules and manually recorded marks. Results are visible to students as soon as they are saved.</p></div>
    {canManage && <Card><CardContent className="pt-6">
      <form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
        <h2 className="text-lg font-semibold sm:col-span-2">Schedule exam</h2>
        <label className="text-sm">Course<select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3" value={courseId} onChange={(event) => setCourseId(event.target.value)} required>
          <option value="">Select a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.code} — {course.name}</option>)}
        </select></label>
        <label className="text-sm">Exam title<Input className="mt-1" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} required /></label>
        <label className="text-sm">Date and time<Input className="mt-1" type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} required /></label>
        <label className="text-sm">Location<Input className="mt-1" value={location} onChange={(event) => setLocation(event.target.value)} maxLength={160} required /></label>
        <label className="text-sm">Maximum marks<Input className="mt-1" type="number" min="1" max="10000" step="1" value={maxMarks} onChange={(event) => setMaxMarks(event.target.value)} required /></label>
        <div className="sm:col-span-2"><Button disabled={saving || coursesLoading || Boolean(coursesError)}>Schedule exam</Button></div>
      </form>
    </CardContent></Card>}
    {[error, actionError].filter(Boolean).map((message) => <p key={message} role="alert" className="text-sm text-destructive">{message}</p>)}
    {loading && <p role="status" className="text-sm text-muted-foreground">Loading exams and results...</p>}
    {canShowExams && visible.length === 0 && <EmptyState title="No exams available" description={isStudent ? "Exams for your enrolled courses will appear here." : "Schedule an exam to get started."} />}
    {canShowExams && visible.map((exam) => {
      const result = isStudent ? results.find((item) => item.examId === exam.id) : undefined;
      return <Card key={exam.id}><CardContent className="space-y-3 pt-6">
        <div><h2 className="text-lg font-semibold">{exam.title}</h2>
          <p className="text-sm text-muted-foreground">{exam.courseCode} — {exam.courseName}</p>
          <p className="text-sm text-muted-foreground">{new Date(exam.startsAt).toLocaleString()} · {exam.location} · Maximum: {exam.maxMarks}</p></div>
        {isStudent && <p className="text-sm">{result ? `Result: ${result.marks} / ${exam.maxMarks}` : "No result recorded"}</p>}
        {canManage && <Button type="button" variant="outline" onClick={() => {
          if (examId !== exam.id) {
            if (selectedCourseId !== exam.courseId) setEnrolledLoading(true);
            setResultsLoading(true);
          }
          setExamId(examId === exam.id ? "" : exam.id);
          setStudentId(""); setMarks(""); setActionError("");
        }}>{examId === exam.id ? "Close results" : "Manage results"}</Button>}
        {canManage && examId === exam.id && !studentsLoading && !enrolledLoading && !resultsLoading && !studentsError && !enrolledError && !resultsError && <form onSubmit={grade} className="space-y-3">
          <label className="block text-sm">Student<select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3" value={studentId} onChange={(event) => { setStudentId(event.target.value); setMarks(""); }} required>
            <option value="">Select an enrolled student</option>
            {roster.map((student) => <option key={student.id} value={student.id}>{student.name || student.email || student.id}</option>)}
          </select></label>
          {studentId && <p className="text-sm text-muted-foreground">{results.find((item) => item.studentId === studentId) ? `Current marks: ${results.find((item) => item.studentId === studentId)?.marks} / ${exam.maxMarks}` : "No result recorded"}</p>}
          <label className="block text-sm">Marks<Input className="mt-1" type="number" min="0" max={exam.maxMarks} step="1" value={marks} onChange={(event) => setMarks(event.target.value)} required /></label>
          <Button disabled={saving || !studentId}>Save result</Button>
        </form>}
      </CardContent></Card>;
    })}
  </div>;
}
