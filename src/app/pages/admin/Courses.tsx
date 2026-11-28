import { useEffect, useState } from "react";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Search, Plus, BookOpen } from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { db, functions, isFirebaseConfigured } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";

type Course = {
  id: string | number;
  code: string;
  name: string;
  department: string;
  credits: number;
  semester: string;
  faculty: string;
  published?: boolean;
};

export function Courses() {
  const [searchTerm, setSearchTerm] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [form, setForm] = useState({ code: "", name: "", department: "", credits: 3, semester: "1st", faculty: "" });
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const { user } = useAuth();
  const canManage = Boolean(user?.role && ["admin", "principal", "hod", "staff"].includes(user.role));

  useEffect(() => {
    if (!db) return;
    if (!user?.tenantId) {
      setError("Your account is not associated with an institution.");
      return;
    }
    return onSnapshot(
      query(collection(db, "courses"), where("tenantId", "==", user.tenantId)),
      (snapshot) => {
        setCourses(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Course));
        setError("");
      },
      (snapshotError) => setError(`Unable to load courses: ${snapshotError.message}`),
    );
  }, [user?.tenantId]);

  const filteredCourses = courses.filter(
    (course) =>
      course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.code.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const closeForm = () => {
    setShowAdd(false);
    setEditingCourseId(null);
    setForm({ code: "", name: "", department: "", credits: 3, semester: "1st", faculty: "" });
    setError("");
  };

  const saveCourse = async () => {
    if (!functions) return;
    setIsSaving(true);
    setError("");
    try {
      if (editingCourseId) {
        await httpsCallable(functions, "updateCourse")({ ...form, id: editingCourseId });
      } else {
        await httpsCallable(functions, "createCourse")(form);
      }
      closeForm();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save course.");
    } finally {
      setIsSaving(false);
    }
  };

  const setPublished = async (course: Course) => {
    if (!functions) return;
    setError("");
    try {
      await httpsCallable(functions, "publishCourse")({
        id: String(course.id),
        published: course.published !== true,
      });
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : "Unable to update course visibility.");
    }
  };

  const deleteCourse = async (course: Course) => {
    if (!functions || !window.confirm(`Delete "${course.name}"?`)) return;
    setError("");
    try {
      await httpsCallable(functions, "deleteCourse")({ id: String(course.id) });
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete course.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Course Management</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">
            Manage all courses and subjects
          </p>
        </div>
        {isFirebaseConfigured && canManage && (
          <Button variant="primary" onClick={() => {
            setEditingCourseId(null);
            setError("");
            setShowAdd(true);
          }}>
            <Plus className="w-4 h-4 mr-2" />
            Add Course
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="pt-6">
          {!isFirebaseConfigured && (
            <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              Configure Firebase to load and manage courses.
            </p>
          )}
          {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">{error}</p>}
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Search courses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCourses.map((course) => (
              <Card key={course.id} hover>
                <CardContent className="p-6">
                  <div className="flex items-start gap-3 mb-4">
                    <div className="p-3 bg-primary/10 rounded-lg">
                      <BookOpen className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{course.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {course.code}
                      </p>
                      {isFirebaseConfigured && (
                        <p className={`mt-1 text-xs font-medium ${course.published ? "text-emerald-600" : "text-amber-600"}`}>
                          {course.published ? "Published" : "Draft"}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Department:</span>
                      <span className="font-medium">{course.department}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Credits:</span>
                      <span className="font-medium">{course.credits}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Semester:</span>
                      <span className="font-medium">{course.semester}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Faculty:</span>
                      <span className="font-medium">{course.faculty}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-border">
                    {isFirebaseConfigured && canManage && (
                      <Button variant="outline" size="sm" onClick={() => {
                        setEditingCourseId(String(course.id));
                        setForm({
                          code: course.code,
                          name: course.name,
                          department: course.department,
                          credits: course.credits,
                          semester: course.semester,
                          faculty: course.faculty,
                        });
                        setError("");
                        setShowAdd(true);
                      }}>
                        Edit
                      </Button>
                    )}
                    {isFirebaseConfigured && canManage && (
                      <Button variant="outline" size="sm" onClick={() => setPublished(course)}>
                        {course.published ? "Unpublish" : "Publish"}
                      </Button>
                    )}
                    {isFirebaseConfigured && canManage && (
                      <Button variant="outline" size="sm" onClick={() => deleteCourse(course)}>
                        Delete
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          {filteredCourses.length === 0 && !error && (
            <EmptyState
              title={searchTerm ? "No matching courses" : "No courses yet"}
              description={searchTerm ? "Try a different search term." : "Courses created for your institution will appear here."}
            />
          )}
        </CardContent>
      </Card>
      {showAdd && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4">
          <Card className="w-full max-w-lg">
            <CardContent className="space-y-4 p-6">
              <h2 className="text-xl font-bold">{editingCourseId ? "Edit course" : "Add course"}</h2>
              {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">{error}</p>}
              <Input placeholder="Course code" value={form.code} disabled={Boolean(editingCourseId)} onChange={(event) => setForm({ ...form, code: event.target.value })} />
              {(["name", "department", "semester", "faculty"] as const).map((field) => (
                <Input key={field} placeholder={field[0].toUpperCase() + field.slice(1)} value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} />
              ))}
              <Input type="number" min="1" placeholder="Credits" value={form.credits} onChange={(event) => setForm({ ...form, credits: Number(event.target.value) })} />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={closeForm}>Cancel</Button>
                <Button disabled={isSaving || !functions} onClick={saveCourse}>{isSaving ? "Saving..." : "Save course"}</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
