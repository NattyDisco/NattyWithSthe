import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AttendanceCalendar from "@/components/attendance/AttendanceCalendar";
import AttendanceReport from "@/components/attendance/AttendanceReport";
import AttendanceOverview from "@/components/attendance/AttendanceOverview";

const Attendance = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Attendance Management</h1>
        <p className="text-muted-foreground">Track attendance, mark records, and generate reports.</p>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="mark">Mark Attendance</TabsTrigger>
          <TabsTrigger value="report">Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <AttendanceOverview />
        </TabsContent>

        <TabsContent value="mark">
          <AttendanceCalendar />
        </TabsContent>

        <TabsContent value="report">
          <AttendanceReport />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Attendance;
