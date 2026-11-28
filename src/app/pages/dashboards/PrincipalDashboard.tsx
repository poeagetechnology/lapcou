import { KPICard } from "../../components/dashboard/KPICard";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { EmptyState } from "../../components/ui/EmptyState";
import {
  Users,
  GraduationCap,
  TrendingUp,
  Award,
  CheckCircle,
  Clock,
} from "lucide-react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const performanceData: Array<{ department: string; performance: number }> = [];

const attendanceData: Array<{ month: string; rate: number }> = [];

const pendingApprovals: Array<{ id: string; type: string; from: string; department: string; date: string }> = [];

export function PrincipalDashboard() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Principal Dashboard</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">
            Overview of learning performance and institutional approvals.
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-sm font-medium shadow-lg shadow-blue-500/25">
          <TrendingUp className="w-4 h-4" />
          Performance data unavailable
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <KPICard
          title="Total Students"
          value="—"
          icon={GraduationCap}
          color="primary"
        />
        <KPICard
          title="Faculty Members"
          value="—"
          icon={Users}
          color="secondary"
        />
        <KPICard
          title="Overall Performance"
          value="—"
          icon={TrendingUp}
          color="accent"
        />
        <KPICard
          title="Pending Approvals"
          value="—"
          icon={Clock}
          color="warning"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500" />
              Department Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            {performanceData.length === 0 && <EmptyState title="No department performance data" description="Performance reports will appear here when available." />}
            <ResponsiveContainer width="100%" height={300} className={performanceData.length === 0 ? "hidden" : undefined}>
              <BarChart data={performanceData}>
                <defs>
                  <linearGradient id="principalBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6c3bff" />
                    <stop offset="100%" stopColor="#0891b2" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
                <XAxis dataKey="department" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                    color: "var(--foreground)",
                  }}
                />
                <Bar
                  dataKey="performance"
                  fill="url(#principalBarGrad)"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600" />
              Attendance Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            {attendanceData.length === 0 && <EmptyState title="No attendance trends" description="Attendance data will appear here when it is recorded." />}
            <ResponsiveContainer width="100%" height={300} className={attendanceData.length === 0 ? "hidden" : undefined}>
              <LineChart data={attendanceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                    color: "var(--foreground)",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="rate"
                  stroke="#22C55E"
                  strokeWidth={3}
                  dot={{ fill: "#22C55E", r: 5, strokeWidth: 2, stroke: "#fff" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Pending Approvals</CardTitle>
            <Button variant="ghost" size="sm">
              View All
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {pendingApprovals.length === 0 && <EmptyState title="No pending approvals" description="Items awaiting approval will appear here." />}
            {pendingApprovals.map((approval) => (
              <div
                key={approval.id}
                className="flex items-center justify-between p-4 border border-border rounded-lg hover:border-primary/50 transition-colors"
              >
                <div>
                  <h4 className="font-medium">{approval.type}</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    From: {approval.from} ({approval.department})
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Date: {approval.date}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    Reject
                  </Button>
                  <Button variant="accent" size="sm">
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Approve
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-violet-500 to-pink-600" />
              Top Performing Students
            </CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState title="No student performance data" description="Rankings will appear after performance records are available." />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-amber-500 to-orange-600" />
              Recent Activities
            </CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState title="No recent activity" description="Institution updates will appear here when available." />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
