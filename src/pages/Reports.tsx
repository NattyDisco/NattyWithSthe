import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmployeeReports from "@/components/reports/EmployeeReports";
import AttendanceReports from "@/components/reports/AttendanceReports";
import DocumentReports from "@/components/reports/DocumentReports";
import LeaveReports from "@/components/reports/LeaveReports";
import TaskReports from "@/components/reports/TaskReports";
import POSReports from "@/components/reports/POSReports";

const Reports = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports & Analytics</h1>
        <p className="text-muted-foreground">Comprehensive reports across all system modules.</p>
      </div>

      <Tabs defaultValue="employees" className="space-y-4">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="employees">Employees</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="leave">Leave</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="pos">POS Sales</TabsTrigger>
        </TabsList>

        <TabsContent value="employees"><EmployeeReports /></TabsContent>
        <TabsContent value="attendance"><AttendanceReports /></TabsContent>
        <TabsContent value="documents"><DocumentReports /></TabsContent>
        <TabsContent value="leave"><LeaveReports /></TabsContent>
        <TabsContent value="tasks"><TaskReports /></TabsContent>
        <TabsContent value="pos"><POSReports /></TabsContent>
      </Tabs>
    </div>
  );
};

export default Reports;
