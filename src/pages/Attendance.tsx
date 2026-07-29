import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AttendanceCalendar from "@/components/attendance/AttendanceCalendar";
import AttendanceReport from "@/components/attendance/AttendanceReport";
import AttendanceOverview from "@/components/attendance/AttendanceOverview";
import CheckInOut from "@/components/attendance/CheckInOut";
import attendanceBg from "@/assets/dashboard-hero.jpg";

const Attendance = () => {
  return (
    <div className="relative">
      {/* Full-screen background */}
      <div
        className="fixed inset-0 z-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${attendanceBg})` }}
        aria-hidden="true"
      />
      <div className="fixed inset-0 z-0 bg-black/40" aria-hidden="true" />

      {/* Foreground content */}
      <div className="relative z-10 space-y-6 rounded-2xl border border-border/50 bg-background/75 backdrop-blur-sm p-4 sm:p-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Attendance Management</h1>
          <p className="text-muted-foreground">Track attendance, mark records, and generate reports.</p>
        </div>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="checkin">Check-In/Out</TabsTrigger>
            <TabsTrigger value="mark">Calendar</TabsTrigger>
            <TabsTrigger value="report">Reports</TabsTrigger>
          </TabsList>

          <TabsContent value="overview"><AttendanceOverview /></TabsContent>
          <TabsContent value="checkin"><CheckInOut /></TabsContent>
          <TabsContent value="mark"><AttendanceCalendar /></TabsContent>
          <TabsContent value="report"><AttendanceReport /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Attendance;
