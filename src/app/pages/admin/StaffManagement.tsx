import { useState } from "react";
import { type DocumentData, type QueryDocumentSnapshot } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { Search } from "lucide-react";
import { useAuth, type UserRole } from "../../context/AuthContext";
import { functions } from "../../lib/firebase";
import { useTenantRecords } from "../../lib/useTenantRecords";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/input";

type Profile = { id: string; name: string; email: string; role: UserRole; department: string };
const readProfile = (item: QueryDocumentSnapshot<DocumentData>): Profile => ({
  id: item.id, name: item.data().name || "", email: item.data().email || "",
  role: item.data().role, department: item.data().department || "",
});
const roleLabels: Record<UserRole, string> = {
  admin: "Administrator", principal: "Principal", hod: "Branch admin",
  staff: "Instructor", student: "Student", parent: "Parent",
};
const roles: UserRole[] = ["admin", "principal", "hod", "staff", "student", "parent"];

export function StaffManagement() {
  const { user } = useAuth();
  const profiles = useTenantRecords("users", user?.tenantId, readProfile);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [role, setRole] = useState<UserRole>("staff");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const canAssign = user?.role === "admin";
  const selected = profiles.data.find((profile) => profile.id === selectedId);
  const term = search.trim().toLowerCase();
  const staff = profiles.data.filter((profile) => ["admin", "principal", "hod", "staff"].includes(profile.role))
    .filter((profile) => [profile.name, profile.email, profile.department].some((value) => value.toLowerCase().includes(term)))
    .sort((a, b) => a.name.localeCompare(b.name));

  const assign = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected || selected.id === user?.id) {
      setActionError("Select another registered user.");
      return;
    }
    if (!functions) { setActionError("Firebase is not configured."); return; }
    if (!window.confirm(`Change ${selected.name || selected.email || selected.id} to ${roleLabels[role]}? This changes their access permissions.`)) return;
    setSaving(true);
    setActionError("");
    setActionMessage("");
    try {
      await httpsCallable(functions, "setUserRole")({ uid: selected.id, role });
      setActionMessage("Role updated. The user must sign out and sign back in to refresh their access.");
      setSelectedId("");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to update the role.");
    } finally { setSaving(false); }
  };

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold">Staff management</h1>
      <p className="mt-1 text-sm text-muted-foreground">Staff with an institution account appear here.</p></div>
    {canAssign && <Card><CardContent className="pt-6">
      <form onSubmit={assign} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><h2 className="text-lg font-semibold">Assign a role</h2>
          <p className="mt-1 text-sm text-muted-foreground">The user must first register with the institution join code. Role changes affect access to institution data.</p></div>
        <label className="text-sm">Registered user<select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3" value={selectedId} onChange={(event) => { setSelectedId(event.target.value); setActionMessage(""); }} required>
          <option value="">Select a user</option>
          {profiles.data.filter((profile) => profile.id !== user?.id).map((profile) => <option key={profile.id} value={profile.id}>{profile.name || profile.email || profile.id} ({profile.email || profile.id})</option>)}
        </select></label>
        <label className="text-sm">New role<select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3" value={role} onChange={(event) => {
          const nextRole = roles.find((item) => item === event.target.value);
          if (nextRole) setRole(nextRole);
          else setActionError("Select a valid role.");
        }}>
          {roles.map((value) => <option key={value} value={value}>{roleLabels[value]}</option>)}
        </select></label>
        <div className="sm:col-span-2"><Button disabled={saving || profiles.loading || Boolean(profiles.error) || !selectedId}>Update role</Button></div>
      </form>
    </CardContent></Card>}
    {profiles.error && <p role="alert" className="text-sm text-destructive">{profiles.error}</p>}
    {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
    {actionMessage && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">{actionMessage}</p>}
    <Card><CardContent className="pt-6">
      <div className="relative mb-6"><Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Search staff" placeholder="Search by name, email or department" value={search} onChange={(event) => setSearch(event.target.value)} className="pl-10" /></div>
      {profiles.loading && <p role="status" className="text-sm text-muted-foreground">Loading staff...</p>}
      {!profiles.loading && !profiles.error && staff.length === 0 && <EmptyState title={term ? "No matching staff" : "No staff yet"} description={term ? "Try a different search term." : "Assigned staff will appear here."} />}
      {!profiles.loading && !profiles.error && staff.length > 0 && <div className="overflow-x-auto"><table className="w-full text-sm">
        <thead><tr className="border-b border-border text-left"><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Department</th></tr></thead>
        <tbody>{staff.map((profile) => <tr key={profile.id} className="border-b border-border">
          <td className="px-4 py-3 font-medium">{profile.name || "—"}</td><td className="px-4 py-3">{profile.email || "—"}</td>
          <td className="px-4 py-3">{roleLabels[profile.role]}</td><td className="px-4 py-3">{profile.department || "—"}</td>
        </tr>)}</tbody>
      </table></div>}
    </CardContent></Card>
  </div>;
}
