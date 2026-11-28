import { useEffect, useMemo, useState } from "react";
import { BookOpen, CheckCircle2, Search } from "lucide-react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { Button } from "../../components/ui/button";
import { EmptyState } from "../../components/ui/EmptyState";
import { db, functions, isFirebaseConfigured } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";

type Course = {
  id: string;
  code: string;
  name: string;
  department: string;
  credits: number;
  semester: string;
  faculty: string;
};

type Tab = "mycourses" | "explore";

const bannerTints = [
  "bg-indigo-600",
  "bg-indigo-700",
  "bg-teal-700",
  "bg-indigo-700",
  "bg-cyan-700",
  "bg-slate-700",
];

function bannerFor(code: string) {
  let hash = 0;
  for (const char of code) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return bannerTints[hash % bannerTints.length];
}

export function CoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<Set<string>>(new Set());
  const [progressByCourse, setProgressByCourse] = useState<Record<string, number>>({});
  const [courseError, setCourseError] = useState("");
  const [enrollmentError, setEnrollmentError] = useState("");
  const [actionError, setActionError] = useState("");
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(true);
  const [enrollingCourseId, setEnrollingCourseId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("mycourses");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!db || !user?.tenantId) return;
    return onSnapshot(
      query(
        collection(db, "courses"),
        where("tenantId", "==", user.tenantId),
        where("published", "==", true),
      ),
      (snapshot) => {
        setCourses(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Course));
        setCourseError("");
        setCoursesLoading(false);
      },
      (snapshotError) => {
        setCourseError(`Unable to load courses: ${snapshotError.message}`);
        setCoursesLoading(false);
      },
    );
  }, [user?.tenantId]);

  useEffect(() => {
    if (!db || !user?.tenantId || !user.id) return;
    return onSnapshot(
      query(
        collection(db, "enrollments"),
        where("tenantId", "==", user.tenantId),
        where("studentId", "==", user.id),
      ),
      (snapshot) => {
        setEnrolledCourseIds(new Set(snapshot.docs.map((item) => item.data().courseId as string)));
        const progress: Record<string, number> = {};
        snapshot.docs.forEach((item) => {
          const value = item.data().progress;
          if (typeof value === "number") progress[item.data().courseId as string] = Math.min(100, Math.max(0, value));
        });
        setProgressByCourse(progress);
        setEnrollmentError("");
        setEnrollmentsLoading(false);
      },
      (snapshotError) => {
        setEnrollmentError(`Unable to load your enrollments: ${snapshotError.message}`);
        setEnrollmentsLoading(false);
      },
    );
  }, [user?.id, user?.tenantId]);

  const enroll = async (courseId: string) => {
    if (!functions) {
      setActionError("Course enrollment is unavailable until Firebase is configured.");
      return;
    }
    setActionError("");
    setEnrollingCourseId(courseId);
    try {
      await httpsCallable(functions, "enrollInCourse")({ courseId });
      setTab("mycourses");
    } catch (enrollError) {
      setActionError(enrollError instanceof Error ? enrollError.message : "Unable to enroll in this course.");
    } finally {
      setEnrollingCourseId(null);
    }
  };

  const myCount = courses.filter((course) => enrolledCourseIds.has(course.id)).length;
  const exploreCount = courses.length - myCount;
  const loading = coursesLoading || enrollmentsLoading;
  const error = courseError || enrollmentError || actionError;

  const visibleCourses = useMemo(() => {
    const term = search.trim().toLowerCase();
    return courses.filter((course) => {
      const enrolled = enrolledCourseIds.has(course.id);
      if (tab === "mycourses" ? !enrolled : enrolled) return false;
      if (!term) return true;
      return [course.name, course.code, course.department, course.faculty]
        .some((field) => field?.toLowerCase().includes(term));
    });
  }, [courses, enrolledCourseIds, tab, search]);

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "mycourses", label: "My Courses", count: myCount },
    { id: "explore", label: "Explore Courses", count: exploreCount },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Courses</h1>
          <p className="mt-1 text-sm text-muted-foreground">Continue your learning and discover courses offered by your institution.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search courses"
            aria-label="Search courses"
            className="w-full rounded-md border border-input bg-input-background py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      <div role="tablist" className="flex gap-6 border-b border-border">
        {tabs.map((item) => (
          <button
            key={item.id}
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`-mb-px flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors ${
              tab === item.id
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {item.label}
            {!loading && !courseError && !enrollmentError && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums">{item.count}</span>
            )}
          </button>
        ))}
      </div>

      {!isFirebaseConfigured && (
        <p className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          Course enrollment is unavailable until Firebase is configured.
        </p>
      )}
      {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">{error}</p>}
      {isFirebaseConfigured && loading && <p role="status" className="text-sm text-muted-foreground">Loading courses...</p>}

      {isFirebaseConfigured && !loading && !error && visibleCourses.length === 0 && (
        <div className="rounded-lg border border-border bg-card p-6">
          <EmptyState
            title={search ? "No matching courses" : tab === "mycourses" ? "You haven't enrolled in any courses" : "No courses to explore"}
            description={
              search
                ? "Try a different search term."
                : tab === "mycourses"
                  ? "Open Explore Courses to enroll in a course from your institution."
                  : "New courses published by your institution will appear here."
            }
          />
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {!loading && !courseError && !enrollmentError && visibleCourses.map((course) => {
          const enrolled = enrolledCourseIds.has(course.id);
          const progress = progressByCourse[course.id];
          return (
            <article key={course.id} className="flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm transition-shadow hover:shadow-md">
              <div className={`flex h-28 items-end justify-between p-4 ${bannerFor(course.code)}`}>
                <span className="rounded bg-white/15 px-2 py-1 text-xs font-medium text-white">{course.code}</span>
                <BookOpen className="h-8 w-8 text-white/70" />
              </div>
              <div className="flex flex-1 flex-col gap-4 p-4">
                <div>
                  <h3 className="line-clamp-2 text-base font-semibold leading-snug">{course.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{course.faculty}</p>
                </div>
                <dl className="grid grid-cols-3 gap-2 text-xs">
                  <div><dt className="text-muted-foreground">Department</dt><dd className="mt-0.5 truncate font-medium">{course.department}</dd></div>
                  <div><dt className="text-muted-foreground">Credits</dt><dd className="mt-0.5 font-medium">{course.credits}</dd></div>
                  <div><dt className="text-muted-foreground">Semester</dt><dd className="mt-0.5 truncate font-medium">{course.semester}</dd></div>
                </dl>
                <div className="mt-auto">
                  {enrolled ? (
                    <div className="space-y-2">
                      {typeof progress === "number" ? (
                        <>
                          <div className="flex justify-between text-xs text-muted-foreground"><span>Progress</span><span className="tabular-nums">{progress}%</span></div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} /></div>
                        </>
                      ) : (
                        <div className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" /> Enrolled
                        </div>
                      )}
                    </div>
                  ) : (
                    <Button className="w-full" disabled={!isFirebaseConfigured || enrollingCourseId !== null} onClick={() => enroll(course.id)}>
                      {enrollingCourseId === course.id ? "Enrolling..." : "Enroll"}
                    </Button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
