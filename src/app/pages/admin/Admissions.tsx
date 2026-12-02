import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import type { Timestamp } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { Check, Copy, X } from "lucide-react";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Modal } from "../../components/ui/Modal";
import { EmptyState } from "../../components/ui/EmptyState";
import { useAuth } from "../../context/AuthContext";
import { db, functions } from "../../lib/firebase";

type Status = "pending" | "approved" | "rejected";

type Application = {
  id: string;
  status: Status;
  name: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  guardianName: string;
  guardianPhone: string;
  previousQualification: string;
  previousInstitution: string;
  previousMarks: number | null;
  statement: string;
  department: string;
  reviewNote: string;
  createdAt: Date | null;
};

type Credentials = { name: string; email: string; temporaryPassword: string };

const filters: Array<{ value: Status | "all"; label: string }> = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

const statusStyle: Record<Status, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200",
  rejected: "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-200",
};

export function Admissions() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [filter, setFilter] = useState<Status | "all">("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Application | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!db || !user?.tenantId) {
      setLoading(false);
      setError("Admissions are unavailable. Check your Firebase and institution configuration.");
      return;
    }
    return onSnapshot(
      query(collection(db, "admissions"), where("tenantId", "==", user.tenantId)),
      (snapshot) => {
        setApplications(
          snapshot.docs
            .map((item) => {
              const data = item.data();
              const text = (value: unknown) => (typeof value === "string" ? value : "");
              return {
                id: item.id,
                status: (data.status as Status) ?? "pending",
                name: text(data.name),
                email: text(data.email),
                phone: text(data.phone),
                dateOfBirth: text(data.dateOfBirth),
                gender: text(data.gender),
                address: text(data.address),
                guardianName: text(data.guardianName),
                guardianPhone: text(data.guardianPhone),
                previousQualification: text(data.previousQualification),
                previousInstitution: text(data.previousInstitution),
                previousMarks: typeof data.previousMarks === "number" ? data.previousMarks : null,
                statement: text(data.statement),
                department: text(data.department),
                reviewNote: text(data.reviewNote),
                createdAt: data.createdAt ? (data.createdAt as Timestamp).toDate() : null,
              } satisfies Application;
            })
            .sort((left, right) => (right.createdAt?.getTime() ?? 0) - (left.createdAt?.getTime() ?? 0)),
        );
        setError("");
        setLoading(false);
      },
      (snapshotError) => {
        setError(`Unable to load applications: ${snapshotError.message}`);
        setLoading(false);
      },
    );
  }, [user?.tenantId]);

  const visible = useMemo(
    () => applications.filter((application) => filter === "all" || application.status === filter),
    [applications, filter],
  );
  const pendingCount = applications.filter((application) => application.status === "pending").length;

  const close = () => {
    setSelected(null);
    setNote("");
    setActionError("");
  };

  const review = async (decision: "approve" | "reject") => {
    if (!functions || !selected) return;
    if (decision === "approve" && !window.confirm(`Approve ${selected.name} and create a student account?`)) return;
    setBusy(true);
    setActionError("");
    try {
      const { data } = await httpsCallable<
        { id: string; decision: string; note: string },
        { status: Status; email?: string; temporaryPassword?: string }
      >(functions, "reviewAdmissionApplication")({ id: selected.id, decision, note });
      const reviewed = selected;
      close();
      if (decision === "approve" && data.temporaryPassword) {
        setCopied(false);
        setCredentials({ name: reviewed.name, email: data.email ?? reviewed.email, temporaryPassword: data.temporaryPassword });
      }
    } catch (reviewError) {
      setActionError(reviewError instanceof Error ? reviewError.message : "Unable to review this application.");
    } finally {
      setBusy(false);
    }
  };

  const copyCredentials = async () => {
    if (!credentials) return;
    await navigator.clipboard.writeText(`Email: ${credentials.email}\nTemporary password: ${credentials.temporaryPassword}`);
    setCopied(true);
  };

  const details: Array<[string, string]> = selected
    ? [
        ["Department", selected.department],
        ["Email", selected.email],
        ["Phone", selected.phone],
        ["Date of birth", selected.dateOfBirth],
        ["Gender", selected.gender || "—"],
        ["Address", selected.address],
        ["Guardian", `${selected.guardianName} (${selected.guardianPhone})`],
        ["Last qualification", selected.previousQualification],
        ["Previous institution", selected.previousInstitution || "—"],
        ["Marks", selected.previousMarks === null ? "—" : `${selected.previousMarks}%`],
        ["Statement", selected.statement || "—"],
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Admissions</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Review online applications. Approving one creates the student account for the applicant's chosen department.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Application status">
            {filters.map((item) => (
              <Button
                key={item.value}
                role="tab"
                aria-selected={filter === item.value}
                size="sm"
                variant={filter === item.value ? "primary" : "outline"}
                onClick={() => setFilter(item.value)}
              >
                {item.label}{item.value === "pending" && pendingCount > 0 ? ` (${pendingCount})` : ""}
              </Button>
            ))}
          </div>

          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">{error}</p>}
          {loading && <p role="status" className="py-8 text-center text-sm text-muted-foreground">Loading applications...</p>}
          {!loading && !error && visible.length === 0 && (
            <EmptyState
              title="No applications"
              description="Applicants can apply at /apply using your institution's join code."
            />
          )}
          {!loading && !error && visible.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="px-4 py-3 font-medium">Applicant</th>
                    <th className="px-4 py-3 font-medium">Department</th>
                    <th className="px-4 py-3 font-medium">Submitted</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((application) => (
                    <tr key={application.id} className="border-b border-border">
                      <td className="px-4 py-3">
                        <p className="font-medium">{application.name}</p>
                        <p className="text-muted-foreground">{application.email}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{application.department}</td>
                      <td className="px-4 py-3 text-muted-foreground">{application.createdAt?.toLocaleDateString() ?? "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyle[application.status]}`}>
                          {application.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant="outline" onClick={() => { setSelected(application); setNote(application.reviewNote); setActionError(""); }}>
                          {application.status === "pending" ? "Review" : "View"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Modal isOpen={Boolean(selected)} onClose={close} title={selected ? `Application: ${selected.name}` : "Application"} size="lg">
        {selected && (
          <div className="space-y-4">
            {actionError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-200">{actionError}</p>}
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {details.map(([label, value]) => (
                <div key={label} className={label === "Address" || label === "Statement" ? "sm:col-span-2" : undefined}>
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium break-words">{value}</dd>
                </div>
              ))}
            </dl>
            {selected.status === "pending" ? (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="review-note" className="text-sm font-medium">Note (optional)</label>
                  <textarea id="review-note" rows={2} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} className="w-full rounded-lg border border-input bg-input-background px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary" />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" disabled={busy} onClick={() => review("reject")}>
                    <X className="mr-2 h-4 w-4" />Reject
                  </Button>
                  <Button disabled={busy || !functions} onClick={() => review("approve")}>
                    <Check className="mr-2 h-4 w-4" />{busy ? "Working..." : "Approve & create account"}
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                This application was {selected.status}.{selected.reviewNote ? ` Note: ${selected.reviewNote}` : ""}
              </p>
            )}
          </div>
        )}
      </Modal>

      <Modal isOpen={Boolean(credentials)} onClose={() => setCredentials(null)} title="Student account created" size="sm">
        {credentials && (
          <div className="space-y-4 text-sm">
            <p>
              Share these sign-in details with <strong>{credentials.name}</strong> securely. The password is shown only
              once; the student can reset it later with "Forgot password".
            </p>
            <div className="space-y-1 rounded-lg bg-muted p-3 font-mono">
              <p>Email: {credentials.email}</p>
              <p>Password: {credentials.temporaryPassword}</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={copyCredentials}>
                <Copy className="mr-2 h-4 w-4" />{copied ? "Copied" : "Copy"}
              </Button>
              <Button onClick={() => setCredentials(null)}>Done</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
