import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { Plus, GraduationCap, BookOpen, ClipboardList } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Modal } from "../../components/ui/Modal";
import { EmptyState } from "../../components/ui/EmptyState";
import { useAuth } from "../../context/AuthContext";
import { db, functions, isFirebaseConfigured } from "../../lib/firebase";

type Department = {
  id: string;
  code: string;
  name: string;
  head: string;
  description: string;
};

const emptyForm = { code: "", name: "", head: "", description: "" };

export function Departments() {
  const { user } = useAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [studentDepartments, setStudentDepartments] = useState<string[]>([]);
  const [courseDepartments, setCourseDepartments] = useState<string[]>([]);
  const [pendingDepartments, setPendingDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const canManage = Boolean(user?.role && ["admin", "principal", "hod", "staff"].includes(user.role));

  useEffect(() => {
    if (!db || !user?.tenantId) {
      setLoading(false);
      setError("Department records are unavailable. Check your Firebase and institution configuration.");
      return;
    }
    const tenantId = user.tenantId;
    const fail = (label: string) => (snapshotError: { message: string }) => {
      setError(`Unable to load ${label}: ${snapshotError.message}`);
      setLoading(false);
    };
    const unsubscribers = [
      onSnapshot(query(collection(db, "departments"), where("tenantId", "==", tenantId)), (snapshot) => {
        setDepartments(
          snapshot.docs
            .map((item) => {
              const data = item.data();
              return {
                id: item.id,
                code: String(data.code ?? ""),
                name: String(data.name ?? ""),
                head: String(data.head ?? ""),
                description: String(data.description ?? ""),
              };
            })
            .sort((left, right) => left.name.localeCompare(right.name)),
        );
        setError("");
        setLoading(false);
      }, fail("departments")),
      onSnapshot(
        query(collection(db, "users"), where("tenantId", "==", tenantId), where("role", "==", "student")),
        (snapshot) => setStudentDepartments(snapshot.docs.map((item) => String(item.data().departmentId ?? ""))),
        fail("students"),
      ),
      onSnapshot(
        query(collection(db, "courses"), where("tenantId", "==", tenantId)),
        (snapshot) => setCourseDepartments(snapshot.docs.map((item) => String(item.data().department ?? "").toLowerCase())),
        fail("courses"),
      ),
      onSnapshot(
        query(collection(db, "admissions"), where("tenantId", "==", tenantId), where("status", "==", "pending")),
        (snapshot) => setPendingDepartments(snapshot.docs.map((item) => String(item.data().departmentId ?? ""))),
        fail("applications"),
      ),
    ];
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [user?.tenantId]);

  const counts = useMemo(() => {
    const tally = (values: string[], key: string) => values.filter((value) => value === key).length;
    return new Map(
      departments.map((department) => [
        department.id,
        {
          students: tally(studentDepartments, department.id),
          courses: tally(courseDepartments, department.name.toLowerCase()),
          pending: tally(pendingDepartments, department.id),
        },
      ]),
    );
  }, [departments, studentDepartments, courseDepartments, pendingDepartments]);

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (department: Department) => {
    setEditingId(department.id);
    setForm({ code: department.code, name: department.name, head: department.head, description: department.description });
    setFormError("");
    setShowForm(true);
  };

  const save = async () => {
    if (!functions) return;
    setIsSaving(true);
    setFormError("");
    try {
      await httpsCallable(functions, editingId ? "updateDepartment" : "createDepartment")(
        editingId ? { ...form, id: editingId } : form,
      );
      closeForm();
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "Unable to save department.");
    } finally {
      setIsSaving(false);
    }
  };

  const remove = async (department: Department) => {
    if (!functions || !window.confirm(`Delete the "${department.name}" department?`)) return;
    setError("");
    try {
      await httpsCallable(functions, "deleteDepartment")({ id: department.id });
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete department.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Department Management</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">
            Students pick one of these departments when they register or apply for admission.
          </p>
        </div>
        {isFirebaseConfigured && canManage && (
          <Button variant="primary" onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Add Department
          </Button>
        )}
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">{error}</p>}
      {loading && <p role="status" className="py-8 text-center text-sm text-muted-foreground">Loading departments...</p>}

      {!loading && !error && departments.length === 0 && (
        <EmptyState
          title="No departments yet"
          description="Add your first department so students can choose it when registering or applying."
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {departments.map((department) => {
          const stats = counts.get(department.id) ?? { students: 0, courses: 0, pending: 0 };
          return (
            <Card key={department.id} hover>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle>{department.name}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">Department code: {department.code}</p>
                    {department.head && <p className="text-sm text-muted-foreground">Head: {department.head}</p>}
                    {department.description && <p className="mt-2 text-sm">{department.description}</p>}
                  </div>
                  {canManage && (
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(department)}>Edit</Button>
                      <Button variant="outline" size="sm" onClick={() => remove(department)}>Delete</Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: "Students", value: stats.students, Icon: GraduationCap },
                    { label: "Courses", value: stats.courses, Icon: BookOpen },
                    { label: "Pending applications", value: stats.pending, Icon: ClipboardList },
                  ].map(({ label, value, Icon }) => (
                    <div key={label} className="flex items-center gap-3 rounded-lg bg-primary/5 p-3">
                      <div className="rounded-lg bg-primary/10 p-2"><Icon className="h-5 w-5 text-primary" /></div>
                      <div>
                        <p className="text-2xl font-bold">{value}</p>
                        <p className="text-xs text-muted-foreground">{label}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Modal isOpen={showForm} onClose={closeForm} title={editingId ? "Edit department" : "Add department"}>
        <div className="space-y-4">
          {formError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">{formError}</p>}
          <div className="space-y-1.5">
            <label htmlFor="department-code" className="text-sm font-medium">Code</label>
            <Input id="department-code" placeholder="e.g. CSE" value={form.code} disabled={Boolean(editingId)} onChange={(event) => setForm({ ...form, code: event.target.value })} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="department-name" className="text-sm font-medium">Name</label>
            <Input id="department-name" placeholder="e.g. Computer Science & Engineering" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="department-head" className="text-sm font-medium">Head of department (optional)</label>
            <Input id="department-head" value={form.head} onChange={(event) => setForm({ ...form, head: event.target.value })} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="department-description" className="text-sm font-medium">Description (optional)</label>
            <textarea id="department-description" rows={3} maxLength={500} className="w-full rounded-lg border border-input bg-input-background px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={closeForm}>Cancel</Button>
            <Button disabled={isSaving || !functions || !form.code.trim() || !form.name.trim()} onClick={save}>
              {isSaving ? "Saving..." : "Save department"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
