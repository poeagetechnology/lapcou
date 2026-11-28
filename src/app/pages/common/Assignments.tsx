import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { useAuth } from "../../context/AuthContext";
import { db, functions } from "../../lib/firebase";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/input";

type Assignment = {
  id: string;
  title: string;
  description: string;
  dueAt: number | null;
};

type Submission = {
  id: string;
  assignmentId: string;
  studentId: string;
  text: string;
};

export function Assignments() {
  const { user } = useAuth();
  const canManage = Boolean(user && ["admin", "principal", "hod", "staff"].includes(user.role));
  const isStudent = user?.role === "student";
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [submissionsLoading, setSubmissionsLoading] = useState(true);
  const [assignmentError, setAssignmentError] = useState("");
  const [submissionError, setSubmissionError] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);
  const submissionAssignmentId = canManage ? selectedId : "";

  useEffect(() => {
    if (!db || !user?.tenantId) {
      setLoading(false);
      setAssignmentError("Assignments are unavailable. Check your Firebase and institution configuration.");
      return;
    }
    return onSnapshot(
      query(collection(db, "assignments"), where("tenantId", "==", user.tenantId)),
      (snapshot) => {
        setAssignments(snapshot.docs.map((item) => {
          const data = item.data();
          return {
            id: item.id,
            title: typeof data.title === "string" ? data.title : "",
            description: typeof data.description === "string" ? data.description : "",
            dueAt: typeof data.dueAt === "number" ? data.dueAt : null,
          };
        }));
        setAssignmentError("");
        setLoading(false);
      },
      (error) => {
        setAssignmentError(`Unable to load assignments: ${error.message}`);
        setLoading(false);
      },
    );
  }, [user?.tenantId]);

  useEffect(() => {
    setSubmissions([]);
    setSubmissionError("");
    if (!db || !user?.tenantId || !user.id || (!isStudent && (!canManage || !submissionAssignmentId))) {
      setSubmissionsLoading(false);
      return;
    }
    setSubmissionsLoading(true);
    const submissionsQuery = isStudent
      ? query(collection(db, "assignmentSubmissions"), where("tenantId", "==", user.tenantId), where("studentId", "==", user.id))
      : query(collection(db, "assignmentSubmissions"), where("tenantId", "==", user.tenantId), where("assignmentId", "==", submissionAssignmentId));
    return onSnapshot(
      submissionsQuery,
      (snapshot) => {
        setSubmissions(snapshot.docs.map((item) => {
          const data = item.data();
          return { id: item.id, assignmentId: data.assignmentId, studentId: data.studentId, text: data.text };
        }));
        setSubmissionError("");
        setSubmissionsLoading(false);
      },
      (error) => {
        setSubmissionError(`Unable to load submissions: ${error.message}`);
        setSubmissionsLoading(false);
      },
    );
  }, [user?.tenantId, user?.id, isStudent, canManage, submissionAssignmentId]);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!functions) {
      setActionError("Firebase is not configured.");
      return;
    }
    setSaving(true);
    setActionError("");
    try {
      await httpsCallable(functions, "createAssignment")({
        title,
        description,
        dueAt: dueAt ? new Date(dueAt).getTime() : null,
      });
      setTitle("");
      setDescription("");
      setDueAt("");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to create assignment.");
    } finally {
      setSaving(false);
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!functions) {
      setActionError("Firebase is not configured.");
      return;
    }
    setSaving(true);
    setActionError("");
    try {
      await httpsCallable(functions, "submitAssignment")({ assignmentId: selectedId, text });
      setText("");
      setSelectedId("");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to submit assignment.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Assignments</h1>
        <p className="mt-1 text-sm text-muted-foreground">Assignments are visible to all students in your institution.</p>
      </div>
      {canManage && (
        <Card><CardContent className="pt-6">
          <form onSubmit={create} className="space-y-4">
            <h2 className="text-lg font-semibold">Create assignment</h2>
            <label className="block text-sm">Title<Input className="mt-1" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} required /></label>
            <label className="block text-sm">Instructions<textarea className="mt-1 min-h-24 w-full rounded-md border border-input bg-input-background p-3 text-sm" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={10000} required /></label>
            <label className="block text-sm">Due date (optional)<Input className="mt-1" type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} /></label>
            <Button disabled={saving}>Create assignment</Button>
          </form>
        </CardContent></Card>
      )}
      {[assignmentError, submissionError, actionError].filter(Boolean).map((error) => (
        <p key={error} role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">{error}</p>
      ))}
      {loading && <p role="status" className="text-sm text-muted-foreground">Loading assignments...</p>}
      {!loading && !assignmentError && assignments.length === 0 && (
        <EmptyState title="No assignments available" description="Assignments created by your institution will appear here." />
      )}
      {assignments.map((assignment) => {
        const submission = isStudent ? submissions.find((item) => item.assignmentId === assignment.id) : undefined;
        const selected = selectedId === assignment.id;
        return (
          <Card key={assignment.id}><CardContent className="space-y-4 pt-6">
            <div>
              <h2 className="text-lg font-semibold">{assignment.title}</h2>
              <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{assignment.description}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {assignment.dueAt ? `Due: ${new Date(assignment.dueAt).toLocaleString()}` : "No due date"}
              </p>
            </div>
            {isStudent && submission && <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">Submitted</p>}
            {(isStudent || canManage) && (
              <Button variant="outline" type="button" onClick={() => {
                setSelectedId(selected ? "" : assignment.id);
                setText(submission?.text || "");
                setActionError("");
              }} disabled={isStudent && (submissionsLoading || Boolean(submissionError))}>
                {selected ? "Close" : isStudent ? (submission ? "View or update submission" : "Submit assignment") : "View submissions"}
              </Button>
            )}
            {selected && isStudent && (
              <form onSubmit={submit} className="space-y-3">
                <label className="block text-sm">Your submission<textarea className="mt-1 min-h-28 w-full rounded-md border border-input bg-input-background p-3 text-sm" value={text} onChange={(event) => setText(event.target.value)} maxLength={10000} required /></label>
                <Button disabled={saving}>{saving ? "Saving..." : "Submit"}</Button>
              </form>
            )}
            {selected && canManage && !submissionError && (
              submissionsLoading
                ? <p role="status" className="text-sm text-muted-foreground">Loading submissions...</p>
                : submissions.length === 0
                ? <p className="text-sm text-muted-foreground">No submissions yet.</p>
                : <div className="space-y-3">{submissions.map((item) => (
                  <div key={item.id} className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground">Student ID: {item.studentId}</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm">{item.text}</p>
                  </div>
                ))}</div>
            )}
          </CardContent></Card>
        );
      })}
    </div>
  );
}
