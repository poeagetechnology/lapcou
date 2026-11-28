import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { Search } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../lib/firebase";
import { Card, CardContent } from "../../components/ui/card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/input";

type Student = {
  id: string;
  name: string;
  email: string;
  department?: string;
};

export function Students() {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!db || !user?.tenantId) {
      setLoading(false);
      setError("Student records are unavailable. Check your Firebase and institution configuration.");
      return;
    }
    setLoading(true);
    return onSnapshot(
      query(collection(db, "users"), where("tenantId", "==", user.tenantId), where("role", "==", "student")),
      (snapshot) => {
        setStudents(snapshot.docs.map((item) => {
          const data = item.data();
          return {
            id: item.id,
            name: typeof data.name === "string" ? data.name : "",
            email: typeof data.email === "string" ? data.email : "",
            department: typeof data.department === "string" ? data.department : undefined,
          };
        }));
        setError("");
        setLoading(false);
      },
      (snapshotError) => {
        setError(`Unable to load students: ${snapshotError.message}`);
        setLoading(false);
      },
    );
  }, [user?.tenantId]);

  const term = search.trim().toLowerCase();
  const filtered = students.filter((student) =>
    [student.name, student.email, student.department ?? ""].some((value) => value.toLowerCase().includes(term)),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Student Management</h1>
        <p className="mt-1 text-sm text-muted-foreground">Students registered with your institution appear here automatically.</p>
      </div>
      <Card>
        <CardContent className="pt-6">
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search students" placeholder="Search by name, email or department" value={search} onChange={(event) => setSearch(event.target.value)} className="pl-10" />
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">{error}</p>}
          {loading && <p role="status" className="py-8 text-center text-sm text-muted-foreground">Loading students...</p>}
          {!loading && !error && filtered.length === 0 && (
            <EmptyState title={term ? "No matching students" : "No students yet"} description={term ? "Try a different search term." : "Students can register using your institution's join code."} />
          )}
          {!loading && !error && filtered.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Department</th>
                </tr></thead>
                <tbody>
                  {filtered.map((student) => (
                    <tr key={student.id} className="border-b border-border">
                      <td className="px-4 py-3 font-medium">{student.name || "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{student.email || "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{student.department || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
