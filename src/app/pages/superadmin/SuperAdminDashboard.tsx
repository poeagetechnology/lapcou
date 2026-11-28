import { useEffect, useState } from "react";
import { Link } from "react-router";
import { motion } from "motion/react";
import { Building2, BookOpen, GraduationCap, Layers, ShieldCheck, UserCog, Users, ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { KPICard } from "../../components/dashboard/KPICard";
import { platformApi, errorMessage, PlatformStats } from "../../lib/platformAdmin";

function Meter({ label, value, total, tone }: { label: string; value: number; total: number; tone: string }) {
  const percent = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground tabular-nums">
          {value} / {total} · {percent}%
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted">
        <motion.div
          className={`h-full rounded-full ${tone}`}
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
        />
      </div>
    </div>
  );
}

const shortcuts = [
  { to: "/superadmin/institutions", label: "Manage institutions", hint: "Create, suspend, rotate join codes", icon: Building2 },
  { to: "/superadmin/users", label: "Manage users", hint: "Roles, access and accounts", icon: UserCog },
  { to: "/superadmin/courses", label: "Review courses", hint: "Publish or remove courses", icon: BookOpen },
];

export function SuperAdminDashboard() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    platformApi.stats().then(setStats).catch((e) => setError(errorMessage(e)));
  }, []);

  return (
    <div className="space-y-6">
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!stats && !error && <p className="text-sm text-muted-foreground">Loading platform data...</p>}

      {stats && (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <KPICard title="Institutions" value={stats.institutions} icon={Building2} color="primary" />
            <KPICard title="Total users" value={stats.users} icon={Users} color="secondary" />
            <KPICard title="Courses" value={stats.courses} icon={BookOpen} color="accent" />
            <KPICard title="Enrollments" value={stats.enrollments} icon={Layers} color="warning" />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Platform composition</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <Meter label="Active institutions" value={stats.activeInstitutions} total={stats.institutions} tone="bg-accent" />
                <Meter label="Students" value={stats.students} total={stats.users} tone="bg-primary" />
                <Meter label="Staff & admins" value={stats.staff} total={stats.users} tone="bg-secondary" />
                <div className="grid grid-cols-3 gap-3 pt-2">
                  {[
                    { icon: GraduationCap, label: "Students", value: stats.students },
                    { icon: ShieldCheck, label: "Staff & admins", value: stats.staff },
                    { icon: Building2, label: "Active", value: stats.activeInstitutions },
                  ].map(({ icon: Icon, label, value }, index) => (
                    <motion.div
                      key={label}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.3 + index * 0.1 }}
                      className="rounded-xl bg-muted p-4 text-center"
                    >
                      <Icon className="mx-auto h-5 w-5 text-primary" />
                      <p className="mt-2 text-xl font-bold tabular-nums">{value}</p>
                      <p className="text-xs text-muted-foreground">{label}</p>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Quick actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {shortcuts.map(({ to, label, hint, icon: Icon }, index) => (
                  <motion.div
                    key={to}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 + index * 0.1 }}
                  >
                    <Link
                      to={to}
                      className="group flex items-center gap-3 rounded-xl border border-border p-3 transition hover:border-primary/40 hover:bg-muted"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{label}</span>
                        <span className="block truncate text-xs text-muted-foreground">{hint}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-primary" />
                    </Link>
                  </motion.div>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
