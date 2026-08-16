import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmployeeSearchSelect } from "@/components/EmployeeSearchSelect";
import { useEmployees } from "@/context/EmployeeContext";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { format, differenceInCalendarDays } from "date-fns";
import { CalendarIcon, FileText, Loader2, Download } from "lucide-react";
import { toast } from "sonner";

interface ReportData {
  daysPresent: number;
  daysAbsent: number;
  daysLeave: number;
  daysHoliday: number;
  daysSick: number;
  daysHalfDay: number;
  totalRecords: number;
  totalCalendarDays: number;
  attendanceRate: number;
}

interface AllEmployeesReportRow {
  id: string;
  name: string;
  data: ReportData;
}

const AttendanceReport = () => {
  const { employees } = useEmployees();
  const [reportEmployee, setReportEmployee] = useState('');
  const [reportFrom, setReportFrom] = useState<Date>();
  const [reportTo, setReportTo] = useState<Date>();
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [allEmployeesReport, setAllEmployeesReport] = useState<Array<{ id: string; name: string; data: ReportData }>>([]);
  const [reportMode, setReportMode] = useState<'single' | 'all'>('single');

  useEffect(() => {
    if (!reportFrom || !reportTo) return;
  }, [reportFrom, reportTo]);

  const generateSingleReport = async () => {
    if (!reportEmployee || !reportFrom || !reportTo) {
      toast.warning("Select employee and date range");
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { toast.error("Not authenticated"); return; }

      const { data, error } = await supabase.rpc('get_attendance_report', {
        p_user_id: user.id,
        p_employee_id: reportEmployee,
        p_start_date: format(reportFrom, 'yyyy-MM-dd'),
        p_end_date: format(reportTo, 'yyyy-MM-dd'),
      });

      if (error) throw error;

      const result = data?.[0];
      const totalCalendarDays = differenceInCalendarDays(reportTo, reportFrom) + 1;
      const daysPresent = result?.days_present ?? 0;

      setReportData({
        daysPresent,
        daysAbsent: result?.days_absent ?? 0,
        daysLeave: result?.days_leave ?? 0,
        daysHoliday: result?.days_holiday ?? 0,
         daysSick: 0,
         daysHalfDay: result?.days_half_day ?? 0,
        totalRecords: result?.total_records ?? 0,
        totalCalendarDays,
        attendanceRate: totalCalendarDays > 0 ? Math.round((daysPresent / totalCalendarDays) * 100) : 0,
      });
      toast.success("Report generated");
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate report");
    } finally {
      setLoading(false);
    }
  };

  const generateAllReport = async () => {
    if (!reportFrom || !reportTo) {
      toast.warning("Select date range");
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { toast.error("Not authenticated"); return; }

      const results: Array<{ id: string; name: string; data: ReportData }> = [];
      const totalCalendarDays = differenceInCalendarDays(reportTo, reportFrom) + 1;

      for (const emp of employees) {
        const { data, error } = await supabase.rpc('get_attendance_report', {
          p_user_id: user.id,
          p_employee_id: emp.id,
          p_start_date: format(reportFrom, 'yyyy-MM-dd'),
          p_end_date: format(reportTo, 'yyyy-MM-dd'),
        });

        if (!error && data?.[0]) {
          const r = data[0];
          const daysPresent = r.days_present ?? 0;
          results.push({
            id: emp.id,
            name: emp.name,
            data: {
              daysPresent,
              daysAbsent: r.days_absent ?? 0,
              daysLeave: r.days_leave ?? 0,
              daysHoliday: r.days_holiday ?? 0,
              daysSick: 0,
              daysHalfDay: r.days_half_day ?? 0,
              totalRecords: r.total_records ?? 0,
              totalCalendarDays,
              attendanceRate: totalCalendarDays > 0 ? Math.round((daysPresent / totalCalendarDays) * 100) : 0,
            },
          });
        }
      }

      setAllEmployeesReport(results);
      toast.success(`Report generated for ${results.length} employees`);
    } catch (err) {
      toast.error("Failed to generate report");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = () => {
    if (reportMode === 'all') generateAllReport();
    else generateSingleReport();
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" /> Attendance Report
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Report mode toggle */}
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              variant={reportMode === 'single' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setReportMode('single')}
              className="w-full sm:w-auto"
            >
              Single Employee
            </Button>
            <Button
              variant={reportMode === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setReportMode('all')}
              className="w-full sm:w-auto"
            >
              All Employees
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {reportMode === 'single' && (
              <div>
                <EmployeeSearchSelect
                  value={reportEmployee}
                  onValueChange={setReportEmployee}
                  label="Employee"
                  placeholder="Select employee"
                />
              </div>
            )}
            <div>
              <label className="text-sm font-medium mb-2 block">From Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !reportFrom && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {reportFrom ? format(reportFrom, "PPP") : "Pick start date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={reportFrom} onSelect={setReportFrom} initialFocus className="p-3 pointer-events-auto" />
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">To Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !reportTo && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {reportTo ? format(reportTo, "PPP") : "Pick end date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={reportTo} onSelect={setReportTo} initialFocus className="p-3 pointer-events-auto" />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <Button onClick={handleGenerate} disabled={loading} className="w-full sm:w-auto">
            {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FileText className="h-4 w-4 mr-2" />}
            {loading ? "Generating..." : "Generate Report"}
          </Button>

          {/* Single employee report */}
          {reportMode === 'single' && reportData && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  {employees.find(e => e.id === reportEmployee)?.name}
                  {reportFrom && reportTo && ` — ${format(reportFrom, "dd MMM yyyy")} to ${format(reportTo, "dd MMM yyyy")}`}
                </h3>
                <Badge variant="outline" className={cn(
                  "text-base px-3 py-1",
                  reportData.attendanceRate >= 80 ? "text-success border-success/30" :
                  reportData.attendanceRate >= 50 ? "text-warning border-warning/30" :
                  "text-destructive border-destructive/30"
                )}>
                  {reportData.attendanceRate}% Attendance
                </Badge>
              </div>
              <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
                {[
                  { label: "Calendar Days", value: reportData.totalCalendarDays, color: "text-foreground" },
                  { label: "Days Present", value: reportData.daysPresent, color: "text-success" },
                  { label: "Days Absent", value: reportData.daysAbsent, color: "text-destructive" },
                  { label: "Half Days", value: reportData.daysHalfDay, color: "text-warning" },
                  { label: "Leave Taken", value: reportData.daysLeave, color: "text-info" },
                  { label: "Holidays", value: reportData.daysHoliday, color: "text-accent-foreground" },
                ].map(item => (
                  <Card key={item.label}>
                    <CardContent className="pt-4 pb-4 text-center">
                      <p className="text-sm text-muted-foreground">{item.label}</p>
                      <p className={cn("text-3xl font-bold mt-1", item.color)}>{item.value}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* All employees report */}
          {reportMode === 'all' && allEmployeesReport.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold mb-4">
                All Employees — {reportFrom && reportTo && `${format(reportFrom, "dd MMM yyyy")} to ${format(reportTo, "dd MMM yyyy")}`}
              </h3>
              <div className="rounded-md border overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead className="text-center">Present</TableHead>
                      <TableHead className="text-center">Absent</TableHead>
                      <TableHead className="text-center">Sick</TableHead>
                      <TableHead className="text-center">Leave</TableHead>
                      <TableHead className="text-center">Holiday</TableHead>
                      <TableHead className="text-center">Rate</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allEmployeesReport.map(emp => (
                      <TableRow key={emp.id}>
                        <TableCell className="font-medium whitespace-nowrap">{emp.name}</TableCell>
                        <TableCell className="text-center text-success font-semibold">{emp.data.daysPresent}</TableCell>
                        <TableCell className="text-center text-destructive font-semibold">{emp.data.daysAbsent}</TableCell>
                         <TableCell className="text-center text-warning font-semibold">{emp.data.daysHalfDay}</TableCell>
                        <TableCell className="text-center text-info font-semibold">{emp.data.daysLeave}</TableCell>
                        <TableCell className="text-center font-semibold">{emp.data.daysHoliday}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className={cn(
                            emp.data.attendanceRate >= 80 ? "text-success border-success/30" :
                            emp.data.attendanceRate >= 50 ? "text-warning border-warning/30" :
                            "text-destructive border-destructive/30"
                          )}>
                            {emp.data.attendanceRate}%
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AttendanceReport;
