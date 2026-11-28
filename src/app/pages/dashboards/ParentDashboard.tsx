import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Bell, BookOpen, CalendarDays, CheckCircle2, CreditCard, GraduationCap } from "lucide-react";

const childProgress: Array<{ name: string; progress: number; status: string }> = [];

const upcomingEvents: Array<{ title: string; date: string }> = [];

export function ParentDashboard() {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Parent overview</h1>
          <p className="text-sm text-muted-foreground">Monitor course progress, fees, and milestones for your child.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-500 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-sky-500/20">
          <Bell className="h-4 w-4" />
          Updates unavailable
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Active courses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black">—</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Course completion</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black">—</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Next payment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black">—</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5" />
              Child progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {childProgress.length === 0 && <EmptyState title="No linked learner data" description="Course progress will appear after a learner is linked to your account." />}
            {childProgress.map((course) => (
              <div key={course.name}>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <div className="font-medium">{course.name}</div>
                  <Badge variant="secondary">{course.status}</Badge>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200">
                  <div className="h-2.5 rounded-full bg-gradient-to-r from-indigo-500 to-indigo-500" style={{ width: `${course.progress}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5" />
              Upcoming milestones
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {upcomingEvents.length === 0 && <EmptyState title="No upcoming milestones" description="Upcoming learner events will appear here." />}
            {upcomingEvents.map((event) => (
              <div key={event.title} className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                <div className="rounded-lg bg-indigo-100 p-2 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-medium">{event.title}</div>
                  <div className="text-sm text-muted-foreground">{event.date}</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" />
              Attendance & achievement
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center justify-between"><span>Attendance streak</span><span className="font-medium text-foreground">—</span></div>
            <div className="flex items-center justify-between"><span>Assignments submitted</span><span className="font-medium text-foreground">—</span></div>
            <div className="flex items-center justify-between"><span>Certificates earned</span><span className="font-medium text-foreground">—</span></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Fee status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center justify-between"><span>Current plan</span><span className="font-medium text-foreground">—</span></div>
            <div className="flex items-center justify-between"><span>Next renewal</span><span className="font-medium text-foreground">—</span></div>
            <div className="flex items-center justify-between"><span>Invoice</span><span className="font-medium text-foreground">—</span></div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
