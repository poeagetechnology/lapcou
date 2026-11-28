import { FormEvent, useCallback, useEffect, useState } from "react";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { platformApi, errorMessage, Institution, PlatformUser } from "../../lib/platformAdmin";

const roles = ["admin", "principal", "hod", "staff", "student", "parent"];
const field = "rounded-md border border-border bg-background px-3 py-2 text-sm";

export function SuperAdminUsers() {
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [tenantFilter, setTenantFilter] = useState("");
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "staff", tenantId: "" });

  const loadUsers = useCallback(async () => {
    try {
      setUsers((await platformApi.listUsers(tenantFilter || undefined)).users);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [tenantFilter]);

  useEffect(() => {
    platformApi
      .listInstitutions()
      .then(({ institutions }) => {
        setInstitutions(institutions);
        setForm((f) => ({ ...f, tenantId: f.tenantId || institutions[0]?.id || "" }));
      })
      .catch((e) => setError(errorMessage(e)));
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await action();
      await loadUsers();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const create = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      await platformApi.createUser(form);
      setForm((f) => ({ ...f, name: "", email: "", password: "" }));
    });
  };

  const remove = (user: PlatformUser) => {
    if (!window.confirm(`Permanently delete ${user.email}?`)) return;
    run(() => platformApi.deleteUser(user.id));
  };

  const tenantName = (id: string) => institutions.find((i) => i.id === id)?.name || id;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Users</h1>
        <p className="text-muted-foreground mt-0.5 text-sm">Manage accounts across all institutions</p>
      </div>

      <form onSubmit={create} className="grid grid-cols-1 md:grid-cols-3 gap-2">
        <input className={field} placeholder="Full name" required value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className={field} type="email" placeholder="Email" required value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input className={field} type="password" placeholder="Temporary password (8+)" required minLength={8}
          value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <select className={field} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          {roles.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className={field} required value={form.tenantId}
          onChange={(e) => setForm({ ...form, tenantId: e.target.value })}>
          {institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select>
        <Button variant="primary" type="submit" disabled={busy || !form.tenantId}>Create user</Button>
      </form>

      <div className="flex items-center gap-2">
        <label className="text-sm">Institution</label>
        <select className={field} value={tenantFilter} onChange={(e) => setTenantFilter(e.target.value)}>
          <option value="">All</option>
          {institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="space-y-2">
        {users.map((user) => (
          <Card key={user.id}>
            <CardContent>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium truncate">
                    {user.name} {user.disabled && <span className="text-xs text-red-600">(disabled)</span>}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {user.email} · {tenantName(user.tenantId)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select className={field} value={user.role} disabled={busy}
                    onChange={(e) => run(() => platformApi.setUserRole(user.id, e.target.value, user.tenantId))}>
                    {roles.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                  <Button variant="outline" size="sm" disabled={busy}
                    onClick={() => run(() => platformApi.setUserDisabled(user.id, !user.disabled))}>
                    {user.disabled ? "Enable" : "Disable"}
                  </Button>
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => remove(user)}>Delete</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {users.length === 0 && !error && <p className="text-sm text-muted-foreground">No users found.</p>}
      </div>
    </div>
  );
}
