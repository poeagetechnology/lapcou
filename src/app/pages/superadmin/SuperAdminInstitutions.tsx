import { FormEvent, useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { platformApi, errorMessage, Institution } from "../../lib/platformAdmin";

export function SuperAdminInstitutions() {
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      setInstitutions((await platformApi.listInstitutions()).institutions);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const create = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      const created = await platformApi.createInstitution(name);
      setNotice(`Created "${created.name}" (ID ${created.id}). Join code (shown once): ${created.joinCode}`);
      setName("");
    });
  };

  const toggle = (item: Institution) =>
    run(async () => {
      await platformApi.updateInstitution({
        tenantId: item.id,
        status: item.status === "active" ? "suspended" : "active",
      });
    });

  const rotate = (item: Institution) => {
    if (!window.confirm(`Generate a new join code for ${item.name}? The old code stops working.`)) return;
    run(async () => {
      const result = await platformApi.rotateJoinCode(item.id);
      setNotice(`New join code for ${item.name} (shown once): ${result.joinCode}`);
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Institutions</h1>
        <p className="text-muted-foreground mt-0.5 text-sm">Create and manage tenants</p>
      </div>

      <form onSubmit={create} className="flex gap-2 max-w-xl">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New institution name"
          required
          maxLength={120}
          className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
        <Button variant="primary" type="submit" disabled={busy}>
          <Plus className="w-4 h-4 mr-2" />
          Create
        </Button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {notice && <p className="text-sm break-all rounded-md bg-muted p-3">{notice}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {institutions.map((item) => (
          <Card key={item.id}>
            <CardContent>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{item.name}</p>
                  <p className="text-xs text-muted-foreground break-all">{item.id}</p>
                  <p className="text-sm mt-1">
                    {item.userCount} users · {item.status}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => toggle(item)}>
                    {item.status === "active" ? "Suspend" : "Activate"}
                  </Button>
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => rotate(item)}>
                    New join code
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {institutions.length === 0 && !error && (
          <p className="text-sm text-muted-foreground">No institutions yet.</p>
        )}
      </div>
    </div>
  );
}
