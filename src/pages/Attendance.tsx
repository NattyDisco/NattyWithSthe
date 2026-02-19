import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useEmployees } from "@/context/EmployeeContext";
import { AttendanceStatus, statusConfig } from "@/data/mockData";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { CalendarIcon, FileText, Save } from "lucide-react";
import { toast } from "sonner";

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const statusCycle: (AttendanceStatus | null)[] = [null, 'P', 'A', 'S', 'L', 'H'];

const Attendance = () => {
  const { employees } = useEmployees();
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth().toString());
  const [attendance, setAttendance] = useState<Record<string, Record<string, AttendanceStatus | null>>>({});

  // Report state
  const [reportEmployee, setReportEmployee] = useState('');
  const [reportFrom, setReportFrom] = useState<Date>();
  const [reportTo, setReportTo] = useState<Date>();
  const [reportData, setReportData] = useState<{ totalWorked: number; totalOff: number; totalLeave: number; totalHolidays: number; totalSick: number; totalDays: number } | null>(null);

  const year = parseInt(selectedYear);
  const month = parseInt(selectedMonth);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const getKey = (empId: string, m: number, y: number) => `${empId}-${y}-${m}`;

  const toggleStatus = (day: number) => {
    if (!selectedEmployee) return;
    const key = getKey(selectedEmployee, month, year);
    const dayKey = `${day}`;
    const currentMonthData = attendance[key] || {};
    const current = currentMonthData[dayKey] || null;
    const idx = statusCycle.indexOf(current);
    const next = statusCycle[(idx + 1) % statusCycle.length];
    setAttendance(prev => ({
      ...prev,
      [key]: { ...currentMonthData, [dayKey]: next },
    }));
  };

  const getStatus = (day: number): AttendanceStatus | null => {
    if (!selectedEmployee) return null;
    const key = getKey(selectedEmployee, month, year);
    return attendance[key]?.[`${day}`] || null;
  };

  const isSunday = (day: number) => new Date(year, month, day).getDay() === 0;
  const showCalendar = selectedEmployee && selectedYear && selectedMonth !== '';
  const years = Array.from({ length: 11 }, (_, i) => (2020 + i).toString());

  const saveAttendance = async () => {
    const empName = employees.find(e => e.id === selectedEmployee)?.name;
    const key = getKey(selectedEmployee, month, year);
    const monthData = attendance[key] || {};
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { toast.error("Not authenticated"); return; }

    const records = Object.entries(monthData)
      .filter(([_, status]) => status !== null)
      .map(([day, status]) => ({
        employee_id: selectedEmployee,
        user_id: user.id,
        date: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        status: status as string,
      }));

    if (records.length === 0) { toast.warning("No attendance marked"); return; }

    for (const record of records) {
      const { error } = await supabase
        .from('attendance')
        .upsert(record, { onConflict: 'employee_id,date' })
        .select();
      
      if (error) {
        // Try insert if upsert fails
        await supabase.from('attendance').insert(record);
      }
    }
    
    toast.success(`Attendance saved for ${empName} — ${months[month]} ${year}`);
  };

  const generateReport = async () => {
    if (!reportEmployee || !reportFrom || !reportTo) {
      toast.warning("Select employee and date range");
      return;
    }

    const key = (empId: string) => `${empId}`;
    let totalWorked = 0, totalOff = 0, totalLeave = 0, totalHolidays = 0, totalSick = 0, totalDays = 0;

    // Calculate from local attendance data
    const fromDate = reportFrom;
    const toDate = reportTo;
    const current = new Date(fromDate);

    while (current <= toDate) {
      const y = current.getFullYear();
      const m = current.getMonth();
      const d = current.getDate();
      const attendanceKey = getKey(reportEmployee, m, y);
      const status = attendance[attendanceKey]?.[`${d}`];
      
      totalDays++;
      if (status === 'P') totalWorked++;
      else if (status === 'A') totalOff++;
      else if (status === 'L') totalLeave++;
      else if (status === 'H') totalHolidays++;
      else if (status === 'S') totalSick++;
      else if (current.getDay() === 0) totalHolidays++; // Sundays as holidays
      
      current.setDate(current.getDate() + 1);
    }

    setReportData({ totalWorked, totalOff, totalLeave, totalHolidays, totalSick, totalDays });
    toast.success("Report generated");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Attendance Management</h1>
        <p className="text-muted-foreground">Mark attendance and generate reports.</p>
      </div>

      <Tabs defaultValue="mark" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="mark">Mark Attendance</TabsTrigger>
          <TabsTrigger value="report">Generate Report</TabsTrigger>
        </TabsList>

        <TabsContent value="mark" className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className="text-sm font-medium mb-2 block">Employee</label>
                  <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                    <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                    <SelectContent>
                      {employees.map(emp => (
                        <SelectItem key={emp.id} value={emp.id}>{emp.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Year</label>
                  <Select value={selectedYear} onValueChange={setSelectedYear}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Month</label>
                  <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {months.map((m, i) => <SelectItem key={i} value={i.toString()}>{m}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Legend */}
          <div className="flex flex-wrap gap-3">
            {(Object.entries(statusConfig) as [AttendanceStatus, typeof statusConfig['P']][]).map(([key, cfg]) => (
              <div key={key} className={cn("flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium", cfg.bg, cfg.color)}>
                <span className="font-bold">{key}</span> = {cfg.label}
              </div>
            ))}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium bg-destructive/10 text-destructive">
              Sunday
            </div>
          </div>

          {showCalendar && (
            <Card>
              <CardHeader>
                <CardTitle>{months[month]} {year} — {employees.find(e => e.id === selectedEmployee)?.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-7 gap-1">
                  {dayNames.map(d => (
                    <div key={d} className={cn("text-center text-xs font-semibold py-2", d === 'Sun' && "text-destructive")}>
                      {d}
                    </div>
                  ))}
                  {Array.from({ length: firstDayOfWeek }, (_, i) => (
                    <div key={`empty-${i}`} />
                  ))}
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const day = i + 1;
                    const status = getStatus(day);
                    const sunday = isSunday(day);
                    const cfg = status ? statusConfig[status] : null;
                    return (
                      <button
                        key={day}
                        onClick={() => toggleStatus(day)}
                        className={cn(
                          "relative p-2 rounded-md border text-center transition-all hover:ring-2 hover:ring-ring/30 min-h-[60px] flex flex-col items-center justify-center gap-1",
                          sunday && !status && "bg-destructive/8 border-destructive/25",
                          cfg && cn(cfg.bg, "border-transparent")
                        )}
                      >
                        <span className={cn("text-sm font-medium", sunday && "text-destructive")}>{day}</span>
                        {status && (
                          <Badge variant="outline" className={cn("text-xs px-1.5 py-0", cfg?.color, "border-current/30")}>
                            {status}
                          </Badge>
                        )}
                        {sunday && !status && <span className="text-[10px] text-destructive">Sun</span>}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4 flex justify-end">
                  <Button onClick={saveAttendance}>
                    <Save className="h-4 w-4 mr-2" />Save Attendance
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="report" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" /> Attendance Report
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className="text-sm font-medium mb-2 block">Employee</label>
                  <Select value={reportEmployee} onValueChange={setReportEmployee}>
                    <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                    <SelectContent>
                      {employees.map(emp => (
                        <SelectItem key={emp.id} value={emp.id}>{emp.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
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
              <Button onClick={generateReport} className="w-full md:w-auto">
                <FileText className="h-4 w-4 mr-2" /> Generate Report
              </Button>

              {reportData && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold mb-4">
                    Report: {employees.find(e => e.id === reportEmployee)?.name}
                    {reportFrom && reportTo && ` (${format(reportFrom, "MMM yyyy")} – ${format(reportTo, "MMM yyyy")})`}
                  </h3>
                  <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
                    {[
                      { label: "Total Days", value: reportData.totalDays, color: "text-foreground" },
                      { label: "Days Worked", value: reportData.totalWorked, color: "text-success" },
                      { label: "Days Off", value: reportData.totalOff, color: "text-destructive" },
                      { label: "Sick Days", value: reportData.totalSick, color: "text-warning" },
                      { label: "Leave Taken", value: reportData.totalLeave, color: "text-info" },
                      { label: "Holidays", value: reportData.totalHolidays, color: "text-accent" },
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
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Attendance;
