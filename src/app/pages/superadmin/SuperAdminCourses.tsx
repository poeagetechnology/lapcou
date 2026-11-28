import { useCallback, useEffect, useState } from "react";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { platformApi, errorMessage, PlatformCourse } from "../../lib/platformAdmin";

export function SuperAdminCourses() {
  const [courses, setCourses] = useState<PlatformCourse[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setCourses((await platformApi.listCourses()).courses);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await action();
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = (course: PlatformCourse) => {
    if (!window.confirm(`Delete course ${course.code} (${course.tenantId})?`)) return;
    run(() => platformApi.deleteCourse(course.id));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Courses</h1>
        <p className="text-muted-foreground mt-0.5 text-sm">All courses across institutions</p>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {courses.map((course) => (
          <Card key={course.id}>
            <CardContent>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold truncate">
                    {course.code} · {course.title}
                  </p>
                  <p className="text-xs text-muted-foreground break-all">{course.tenantId}</p>
                  <p className="text-sm mt-1">{course.published ? "Published" : "Draft"}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => run(() => platformApi.setCoursePublished(course.id, !course.published))}
                  >
                    {course.published ? "Unpublish" : "Publish"}
                  </Button>
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => remove(course)}>
                    Delete
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {courses.length === 0 && !error && <p className="text-sm text-muted-foreground">No courses yet.</p>}
      </div>
    </div>
  );
}
