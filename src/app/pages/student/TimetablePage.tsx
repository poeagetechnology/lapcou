import { Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { EmptyState } from "../../components/ui/EmptyState";

export default function TimetablePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Weekly Timetable</h1>
        <p className="text-muted-foreground">Your published class schedule</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            Class schedule
          </CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            title="No timetable available"
            description="Your institution's published schedule will appear here."
          />
        </CardContent>
      </Card>
    </div>
  );
}
