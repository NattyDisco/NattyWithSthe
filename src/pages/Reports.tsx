import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmployeeReports from "@/components/reports/EmployeeReports";
import AttendanceReports from "@/components/reports/AttendanceReports";
import DocumentReports from "@/components/reports/DocumentReports";
import LeaveReports from "@/components/reports/LeaveReports";
import TaskReports from "@/components/reports/TaskReports";
import POSReports from "@/components/reports/POSReports";
import { PageBackground } from "@/components/PageBackground";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const Reports = () => {
  const navigate = useNavigate();
  return (
    <PageBackground variant="reports">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Reports & Analytics</h1>
            <p className="text-muted-foreground">Comprehensive reports across all system modules.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        </div>

        <Tabs defaultValue="employees" className="space-y-4">
          <div className="w-full overflow-x-auto">
            <TabsList className="grid grid-cols-3 sm:grid-cols-6 min-w-[420px]">
              <TabsTrigger value="employees">Employees</TabsTrigger>
              <TabsTrigger value="attendance">Attendance</TabsTrigger>
              <TabsTrigger value="documents">Docs</TabsTrigger>
              <TabsTrigger value="leave">Leave</TabsTrigger>
              <TabsTrigger value="tasks">Tasks</TabsTrigger>
              <TabsTrigger value="pos">POS</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="employees" className="animate-enter"><EmployeeReports /></TabsContent>
          <TabsContent value="attendance" className="animate-enter"><AttendanceReports /></TabsContent>
          <TabsContent value="documents" className="animate-enter"><DocumentReports /></TabsContent>
          <TabsContent value="leave" className="animate-enter"><LeaveReports /></TabsContent>
          <TabsContent value="tasks" className="animate-enter"><TaskReports /></TabsContent>
          <TabsContent value="pos" className="animate-enter"><POSReports /></TabsContent>
        </Tabs>
      </div>
    </PageBackground>
  );
};

export default Reports;
