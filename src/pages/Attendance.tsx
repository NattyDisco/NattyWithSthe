import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AttendanceCalendar from "@/components/attendance/AttendanceCalendar";
import AttendanceReport from "@/components/attendance/AttendanceReport";
import AttendanceOverview from "@/components/attendance/AttendanceOverview";
import CheckInOut from "@/components/attendance/CheckInOut";
import { PageBackground } from "@/components/PageBackground";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const Attendance = () => {
  const navigate = useNavigate();
  return (
    <PageBackground variant="attendance">
      <div className="space-y-6 rounded-3xl border border-border/50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 sm:p-8 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Attendance Management</h1>
            <p className="text-muted-foreground">Track attendance, mark records, and generate reports.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <div className="w-full overflow-x-auto">
            <TabsList className="grid grid-cols-2 sm:grid-cols-4 h-auto p-1 bg-muted/50 min-w-[320px]">
              <TabsTrigger value="overview" className="rounded-xl">Overview</TabsTrigger>
              <TabsTrigger value="checkin" className="rounded-xl">Check-In/Out</TabsTrigger>
              <TabsTrigger value="mark" className="rounded-xl">Calendar</TabsTrigger>
              <TabsTrigger value="report" className="rounded-xl">Reports</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="overview" className="animate-enter"><AttendanceOverview /></TabsContent>
          <TabsContent value="checkin" className="animate-enter"><CheckInOut /></TabsContent>
          <TabsContent value="mark" className="animate-enter"><AttendanceCalendar /></TabsContent>
          <TabsContent value="report" className="animate-enter"><AttendanceReport /></TabsContent>
        </Tabs>
      </div>
    </PageBackground>
  );
};

export default Attendance;
