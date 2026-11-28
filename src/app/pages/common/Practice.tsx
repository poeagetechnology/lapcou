import { useEffect, useState } from "react";
import { collection, doc, getDoc, onSnapshot, query, where, type DocumentData } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { useAuth } from "../../context/AuthContext";
import { db, functions } from "../../lib/firebase";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/input";

type Track = { id: string; name: string; description: string };
type Question = { prompt: string; options: string[] };
type Assessment = {
  id: string;
  trackId: string;
  trackName: string;
  kind: "daily" | "practice";
  title: string;
  durationMinutes: number;
  publishAt: number | null;
  dueAt: number | null;
  questionCount: number;
  questions: Question[];
};
type Attempt = { id: string; assessmentId: string; score: number; total: number; answers: number[] };
type ReviewItem = { correct: boolean; selectedIndex: number; correctIndex: number; explanation: string };
type DraftQuestion = { prompt: string; options: string[]; correctIndex: number; explanation: string };

const staffRoles = ["admin", "principal", "hod", "staff"];
const emptyDraft = (): DraftQuestion => ({ prompt: "", options: ["", "", "", ""], correctIndex: 0, explanation: "" });

function readAssessment(id: string, data: DocumentData): Assessment {
  return {
    id,
    trackId: data.trackId,
    trackName: data.trackName,
    kind: data.kind,
    title: data.title,
    durationMinutes: data.durationMinutes,
    publishAt: data.publishAt ?? null,
    dueAt: data.dueAt ?? null,
    questionCount: data.questionCount,
    questions: Array.isArray(data.questions) ? data.questions : [],
  };
}

function formatTime(value: number | null) {
  return value == null ? "—" : new Date(value).toLocaleString();
}

export function Practice() {
  const { user } = useAuth();
  if (!user?.tenantId) return <p role="alert" className="text-sm text-destructive">Practice is unavailable. Check your institution configuration.</p>;
  if (user.role === "student") return <StudentPractice tenantId={user.tenantId} studentId={user.id} />;
  if (staffRoles.includes(user.role)) return <ManagePractice tenantId={user.tenantId} />;
  return <p role="alert" className="text-sm text-destructive">You do not have access to practice tests.</p>;
}

function StudentPractice({ tenantId, studentId }: { tenantId: string; studentId: string }) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [trackId, setTrackId] = useState<string | null>(null);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loaded, setLoaded] = useState({ tracks: false, profile: false, attempts: false, assessments: false });
  const [error, setError] = useState("");
  const [choosingTrack, setChoosingTrack] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [active, setActive] = useState<Assessment | null>(null);
  const [reviewingId, setReviewingId] = useState("");
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!db) {
      setError("Practice is unavailable until Firebase is configured.");
      return;
    }
    const stopTracks = onSnapshot(query(collection(db, "tracks"), where("tenantId", "==", tenantId)), (snapshot) => {
      setTracks(snapshot.docs.map((item) => ({ id: item.id, name: item.data().name, description: item.data().description || "" })));
      setLoaded((current) => ({ ...current, tracks: true }));
    }, (snapshotError) => setError(`Unable to load tracks: ${snapshotError.message}`));
    const stopProfile = onSnapshot(doc(db, "users", studentId), (snapshot) => {
      setTrackId(snapshot.data()?.trackId ?? null);
      setLoaded((current) => ({ ...current, profile: true }));
    }, (snapshotError) => setError(`Unable to load your profile: ${snapshotError.message}`));
    const stopAttempts = onSnapshot(query(collection(db, "assessmentAttempts"), where("tenantId", "==", tenantId), where("studentId", "==", studentId)), (snapshot) => {
      setAttempts(snapshot.docs.map((item) => ({ id: item.id, assessmentId: item.data().assessmentId, score: item.data().score, total: item.data().total, answers: item.data().answers })));
      setLoaded((current) => ({ ...current, attempts: true }));
    }, (snapshotError) => setError(`Unable to load your results: ${snapshotError.message}`));
    return () => {
      stopTracks();
      stopProfile();
      stopAttempts();
    };
  }, [tenantId, studentId]);

  useEffect(() => {
    setAssessments([]);
    if (!db || !trackId) {
      setLoaded((current) => ({ ...current, assessments: true }));
      return;
    }
    setLoaded((current) => ({ ...current, assessments: false }));
    return onSnapshot(query(collection(db, "assessments"), where("tenantId", "==", tenantId), where("trackId", "==", trackId)), (snapshot) => {
      setAssessments(snapshot.docs.map((item) => readAssessment(item.id, item.data())));
      setLoaded((current) => ({ ...current, assessments: true }));
    }, (snapshotError) => setError(`Unable to load tests: ${snapshotError.message}`));
  }, [tenantId, trackId]);

  const saveTrack = async () => {
    if (!functions || !selectedTrack) return;
    setSaving(true);
    setActionError("");
    try {
      await httpsCallable(functions, "selectTrack")({ trackId: selectedTrack });
      setChoosingTrack(false);
    } catch (saveError) {
      setActionError(saveError instanceof Error ? saveError.message : "Unable to save your track.");
    } finally {
      setSaving(false);
    }
  };

  const loading = !loaded.tracks || !loaded.profile || !loaded.attempts || !loaded.assessments;
  const currentTrack = tracks.find((track) => track.id === trackId);
  const sorted = [...assessments].sort((a, b) => (a.kind === b.kind ? (a.publishAt ?? 0) - (b.publishAt ?? 0) : a.kind === "daily" ? -1 : 1));
  const attemptFor = (assessmentId: string) => attempts.find((item) => item.assessmentId === assessmentId);

  if (active) {
    return <TakeAssessment assessment={active} onDone={() => setActive(null)} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Daily tests & practice</h1>
        <p className="mt-1 text-sm text-muted-foreground">Choose your department track to see its daily tests and practice sets. Results are recorded as soon as you submit.</p>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
      {loading && !error && <p role="status" className="text-sm text-muted-foreground">Loading tests...</p>}
      {!loading && !error && (
        <Card><CardContent className="space-y-3 pt-6">
          {currentTrack && !choosingTrack && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-sm text-muted-foreground">Your track</p><p className="text-lg font-semibold">{currentTrack.name}</p></div>
              <Button type="button" variant="outline" onClick={() => { setSelectedTrack(currentTrack.id); setChoosingTrack(true); }}>Change track</Button>
            </div>
          )}
          {(!currentTrack || choosingTrack) && (
            tracks.length === 0
              ? <EmptyState title="No tracks yet" description="Your institution has not published any department tracks." />
              : <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <label className="block flex-1 text-sm">Department track
                  <select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3" value={selectedTrack} onChange={(event) => setSelectedTrack(event.target.value)}>
                    <option value="">Select a track</option>
                    {tracks.map((track) => <option key={track.id} value={track.id}>{track.name}</option>)}
                  </select>
                </label>
                <Button type="button" disabled={!selectedTrack || saving} onClick={saveTrack}>{saving ? "Saving..." : "Save track"}</Button>
                {choosingTrack && <Button type="button" variant="ghost" onClick={() => setChoosingTrack(false)}>Cancel</Button>}
              </div>
          )}
          {currentTrack && currentTrack.description && !choosingTrack && <p className="text-sm text-muted-foreground">{currentTrack.description}</p>}
        </CardContent></Card>
      )}
      {!loading && !error && currentTrack && !choosingTrack && sorted.length === 0 && (
        <EmptyState title="No tests for this track yet" description="Daily tests and practice sets for your track will appear here." />
      )}
      {!loading && !error && currentTrack && !choosingTrack && sorted.map((item) => {
        const attempt = attemptFor(item.id);
        const isDaily = item.kind === "daily";
        const upcoming = isDaily && now < (item.publishAt ?? 0);
        const closed = isDaily && now >= (item.dueAt ?? Infinity);
        return (
          <Card key={item.id}><CardContent className="space-y-3 pt-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{isDaily ? "Daily test" : "Practice set"}</p>
                <h2 className="text-lg font-semibold">{item.title}</h2>
                <p className="text-sm text-muted-foreground">{item.questionCount} questions · about {item.durationMinutes} minutes</p>
                {isDaily && <p className="text-sm text-muted-foreground">Opens {formatTime(item.publishAt)} · Closes {formatTime(item.dueAt)}</p>}
              </div>
              <div className="text-right">
                {attempt && <p className="font-semibold">Score: {attempt.score} / {attempt.total}</p>}
                {!attempt && upcoming && <p className="text-sm text-muted-foreground">Not open yet</p>}
                {!attempt && closed && <p className="text-sm text-destructive">Missed</p>}
              </div>
            </div>
              <div className="flex flex-wrap gap-2">
              {!upcoming && !closed && (!isDaily || !attempt) && (
                <Button type="button" onClick={() => setActive(item)}>{isDaily ? "Start test" : "Start practice"}</Button>
              )}
              {closed && attempt && (
                <Button type="button" variant="outline" onClick={() => setReviewingId(reviewingId === item.id ? "" : item.id)}>
                  {reviewingId === item.id ? "Hide review" : "Review answers"}
                </Button>
              )}
            </div>
            {reviewingId === item.id && attempt && <DailyReview assessment={item} attempt={attempt} />}
          </CardContent></Card>
        );
      })}
    </div>
  );
}

function TakeAssessment({ assessment, onDone }: { assessment: Assessment; onDone: () => void }) {
  const [answers, setAnswers] = useState<Array<number | undefined>>(() => assessment.questions.map(() => undefined));
  const [result, setResult] = useState<{ score: number; total: number; review: ReviewItem[] | null } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (answers.some((answer) => answer === undefined)) {
      setError("Answer every question before submitting.");
      return;
    }
    if (!functions) {
      setError("Firebase is not configured.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const response = await httpsCallable<
        { assessmentId: string; answers: number[] },
        { id: string; score: number; total: number; review: ReviewItem[] | null }
      >(functions, "submitAssessment")({ assessmentId: assessment.id, answers: answers as number[] });
      setResult({ score: response.data.score, total: response.data.total, review: response.data.review });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to submit this test.");
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="space-y-6">
        <Card><CardContent className="space-y-2 pt-6">
          <h2 className="text-lg font-semibold">{assessment.title} — submitted</h2>
          <p className="text-3xl font-bold">{result.score} / {result.total}</p>
          {result.review === null && <p className="text-sm text-muted-foreground">Answers and explanations for daily tests are released after the test closes.</p>}
        </CardContent></Card>
        {result.review?.map((item, index) => (
          <Card key={index}><CardContent className="space-y-2 pt-6">
            <p className="font-medium">{index + 1}. {assessment.questions[index].prompt}</p>
            <p className={`text-sm ${item.correct ? "text-emerald-700 dark:text-emerald-400" : "text-destructive"}`}>
              {item.correct ? "Correct" : `Incorrect. Your answer: ${assessment.questions[index].options[item.selectedIndex]}`}
            </p>
            {!item.correct && <p className="text-sm">Correct answer: {assessment.questions[index].options[item.correctIndex]}</p>}
            {item.explanation && <p className="text-sm text-muted-foreground">{item.explanation}</p>}
          </CardContent></Card>
        ))}
        <Button type="button" onClick={onDone}>Back to tests</Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{assessment.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{assessment.trackName} · {assessment.kind === "daily" ? "Daily test" : "Practice set"} · about {assessment.durationMinutes} minutes</p>
      </div>
      {assessment.questions.map((question, questionIndex) => (
        <Card key={questionIndex}><CardContent className="space-y-3 pt-6">
          <p className="font-medium">{questionIndex + 1}. {question.prompt}</p>
          {question.options.map((option, optionIndex) => (
            <label key={optionIndex} className="flex cursor-pointer items-center gap-3 rounded-md border border-border p-3 text-sm">
              <input
                type="radio"
                name={`question-${questionIndex}`}
                checked={answers[questionIndex] === optionIndex}
                onChange={() => setAnswers((current) => current.map((item, index) => (index === questionIndex ? optionIndex : item)))}
              />
              {option}
            </label>
          ))}
        </CardContent></Card>
      ))}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-3">
        <Button type="submit" disabled={submitting}>{submitting ? "Submitting..." : "Submit answers"}</Button>
        <Button type="button" variant="outline" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}

function DailyReview({ assessment, attempt }: { assessment: Assessment; attempt: Attempt }) {
  const [keys, setKeys] = useState<Array<{ correctIndex: number; explanation: string }> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!db) return;
    getDoc(doc(db, "assessmentKeys", assessment.id))
      .then((snapshot) => setKeys(snapshot.data()?.answers ?? []))
      .catch((reviewError) => setError(`Unable to load the review: ${reviewError.message}`));
  }, [assessment.id]);

  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (!keys) return <p role="status" className="text-sm text-muted-foreground">Loading review...</p>;
  return (
    <div className="space-y-3">
      {assessment.questions.map((question, index) => {
        const key = keys[index];
        const correct = attempt.answers[index] === key.correctIndex;
        return (
          <div key={index} className="rounded-md border border-border p-3 text-sm">
            <p className="font-medium">{index + 1}. {question.prompt}</p>
            <p className={correct ? "text-emerald-700 dark:text-emerald-400" : "text-destructive"}>Your answer: {question.options[attempt.answers[index]]}</p>
            {!correct && <p>Correct answer: {question.options[key.correctIndex]}</p>}
            {key.explanation && <p className="text-muted-foreground">{key.explanation}</p>}
          </div>
        );
      })}
    </div>
  );
}

function ManagePractice({ tenantId }: { tenantId: string }) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [error, setError] = useState("");
  const [trackName, setTrackName] = useState("");
  const [trackDescription, setTrackDescription] = useState("");
  const [trackId, setTrackId] = useState("");
  const [kind, setKind] = useState<"daily" | "practice">("daily");
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState("15");
  const [publishAt, setPublishAt] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [questions, setQuestions] = useState<DraftQuestion[]>([emptyDraft()]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (!db) {
      setError("Practice is unavailable until Firebase is configured.");
      return;
    }
    const stops = [
      onSnapshot(query(collection(db, "tracks"), where("tenantId", "==", tenantId)), (snapshot) => {
        setTracks(snapshot.docs.map((item) => ({ id: item.id, name: item.data().name, description: item.data().description || "" })));
      }, (snapshotError) => setError(`Unable to load tracks: ${snapshotError.message}`)),
      onSnapshot(query(collection(db, "assessments"), where("tenantId", "==", tenantId)), (snapshot) => {
        setAssessments(snapshot.docs.map((item) => readAssessment(item.id, item.data())));
      }, (snapshotError) => setError(`Unable to load tests: ${snapshotError.message}`)),
      onSnapshot(query(collection(db, "assessmentAttempts"), where("tenantId", "==", tenantId)), (snapshot) => {
        setAttempts(snapshot.docs.map((item) => ({ id: item.id, assessmentId: item.data().assessmentId, score: item.data().score, total: item.data().total, answers: item.data().answers })));
      }, (snapshotError) => setError(`Unable to load results: ${snapshotError.message}`)),
    ];
    return () => stops.forEach((stop) => stop());
  }, [tenantId]);

  const createTrack = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!functions) return;
    setSaving(true);
    setActionError("");
    setMessage("");
    try {
      await httpsCallable(functions, "createTrack")({ name: trackName, description: trackDescription });
      setTrackName("");
      setTrackDescription("");
      setMessage("Track created.");
    } catch (createError) {
      setActionError(createError instanceof Error ? createError.message : "Unable to create the track.");
    } finally {
      setSaving(false);
    }
  };

  const updateQuestion = (index: number, patch: Partial<DraftQuestion>) => {
    setQuestions((current) => current.map((item, position) => (position === index ? { ...item, ...patch } : item)));
  };

  const createAssessment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!functions) return;
    setSaving(true);
    setActionError("");
    setMessage("");
    try {
      const response = await httpsCallable(functions, "createAssessment")({
        trackId,
        kind,
        title,
        durationMinutes: Number(duration),
        publishAt: kind === "daily" && publishAt ? new Date(publishAt).getTime() : null,
        dueAt: kind === "daily" && dueAt ? new Date(dueAt).getTime() : null,
        questions: questions.map((item) => ({
          prompt: item.prompt,
          options: item.options,
          correctIndex: item.correctIndex,
          explanation: item.explanation,
        })),
      });
      setMessage(`Published ${kind === "daily" ? "daily test" : "practice set"} (${response.data.id}).`);
      setTitle("");
      setPublishAt("");
      setDueAt("");
      setQuestions([emptyDraft()]);
    } catch (createError) {
      setActionError(createError instanceof Error ? createError.message : "Unable to publish this test.");
    } finally {
      setSaving(false);
    }
  };

  const statsFor = (assessmentId: string) => {
    const items = attempts.filter((item) => item.assessmentId === assessmentId);
    const percent = items.length ? Math.round((items.reduce((sum, item) => sum + item.score / item.total, 0) / items.length) * 100) : null;
    return { count: items.length, percent };
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Practice & daily tests</h1>
        <p className="mt-1 text-sm text-muted-foreground">Create department tracks, then publish daily tests and practice sets. Students see results as soon as they submit.</p>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
      {message && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">{message}</p>}

      <Card><CardContent className="pt-6">
        <form onSubmit={createTrack} className="grid gap-4 sm:grid-cols-2">
          <h2 className="text-lg font-semibold sm:col-span-2">Department tracks</h2>
          <label className="text-sm">Track name<Input className="mt-1" value={trackName} onChange={(event) => setTrackName(event.target.value)} maxLength={80} required /></label>
          <label className="text-sm">Description<Input className="mt-1" value={trackDescription} onChange={(event) => setTrackDescription(event.target.value)} maxLength={500} /></label>
          <div className="sm:col-span-2 flex flex-wrap gap-2">
            <Button disabled={saving}>Add track</Button>
            <span className="self-center text-sm text-muted-foreground">{tracks.length} tracks: {tracks.map((item) => item.name).join(", ") || "none yet"}</span>
          </div>
        </form>
      </CardContent></Card>

      <Card><CardContent className="pt-6">
        <form onSubmit={createAssessment} className="grid gap-4 sm:grid-cols-2">
          <h2 className="text-lg font-semibold sm:col-span-2">Publish a test</h2>
          <label className="text-sm">Track
            <select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3" value={trackId} onChange={(event) => setTrackId(event.target.value)} required>
              <option value="">Select a track</option>
              {tracks.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className="text-sm">Type
            <select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3" value={kind} onChange={(event) => setKind(event.target.value as "daily" | "practice")}>
              <option value="daily">Daily test (timed window, one attempt)</option>
              <option value="practice">Practice set (unlimited attempts)</option>
            </select>
          </label>
          <label className="text-sm">Title<Input className="mt-1" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} required /></label>
          <label className="text-sm">Recommended minutes<Input className="mt-1" type="number" min="1" max="240" value={duration} onChange={(event) => setDuration(event.target.value)} required /></label>
          {kind === "daily" && <>
            <label className="text-sm">Opens at<Input className="mt-1" type="datetime-local" value={publishAt} onChange={(event) => setPublishAt(event.target.value)} required /></label>
            <label className="text-sm">Closes at<Input className="mt-1" type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} required /></label>
          </>}
          <div className="space-y-4 sm:col-span-2">
            {questions.map((question, index) => (
              <div key={index} className="space-y-3 rounded-md border border-border p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium">Question {index + 1}</p>
                  {questions.length > 1 && <Button type="button" variant="ghost" size="sm" onClick={() => setQuestions((current) => current.filter((_, position) => position !== index))}>Remove</Button>}
                </div>
                <Input aria-label={`Question ${index + 1} prompt`} placeholder="Question prompt" value={question.prompt} onChange={(event) => updateQuestion(index, { prompt: event.target.value })} maxLength={1000} required />
                {question.options.map((option, optionIndex) => (
                  <label key={optionIndex} className="flex items-center gap-3 text-sm">
                    <input type="radio" name={`correct-${index}`} checked={question.correctIndex === optionIndex} onChange={() => updateQuestion(index, { correctIndex: optionIndex })} />
                    <Input aria-label={`Question ${index + 1} option ${optionIndex + 1}`} placeholder={`Option ${optionIndex + 1}`} value={option} maxLength={300} onChange={(event) => updateQuestion(index, { options: question.options.map((item, position) => (position === optionIndex ? event.target.value : item)) })} required />
                  </label>
                ))}
                <p className="text-xs text-muted-foreground">Select the radio button beside the correct option.</p>
                <Input aria-label={`Question ${index + 1} explanation`} placeholder="Explanation shown after answering (optional)" value={question.explanation} maxLength={1000} onChange={(event) => updateQuestion(index, { explanation: event.target.value })} />
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" disabled={questions.length >= 50} onClick={() => setQuestions((current) => [...current, emptyDraft()])}>Add question</Button>
              <Button disabled={saving || !trackId}>Publish</Button>
            </div>
          </div>
        </form>
      </CardContent></Card>

      <h2 className="text-lg font-semibold">Published tests</h2>
      {assessments.length === 0 && <EmptyState title="No tests published" description="Published daily tests and practice sets will appear here." />}
      {[...assessments].sort((a, b) => (b.publishAt ?? 0) - (a.publishAt ?? 0)).map((item) => {
        const stats = statsFor(item.id);
        return (
          <Card key={item.id}><CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
            <div>
              <p className="font-medium">{item.title}</p>
              <p className="text-sm text-muted-foreground">{item.trackName} · {item.kind === "daily" ? "Daily test" : "Practice set"} · {item.questionCount} questions</p>
              {item.kind === "daily" && <p className="text-sm text-muted-foreground">Opens {formatTime(item.publishAt)} · Closes {formatTime(item.dueAt)}</p>}
            </div>
            <p className="text-sm">{stats.count} submissions{stats.percent !== null ? ` · average ${stats.percent}%` : ""}</p>
          </CardContent></Card>
        );
      })}
    </div>
  );
}
