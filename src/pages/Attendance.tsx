import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useEmployees } from "@/context/EmployeeContext";
import { AttendanceStatus, statusConfig } from "@/data/mockData";
import { cn } from "@/lib/utils";

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const statusCycle: (AttendanceStatus | null)[] = [null, 'P', 'A', 'S', 'L', 'H'];

const Attendance = () => {
  const { employees } = useEmployees();
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth().toString());
  const [attendance, setAttendance] = useState<Record<string, Record<string, AttendanceStatus | null>>>({});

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Mark Attendance</h1>
        <p className="text-muted-foreground">Select employee, year and month to mark daily attendance.</p>
      </div>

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
              <Button onClick={() => {
                const empName = employees.find(e => e.id === selectedEmployee)?.name;
                alert(`Attendance saved for ${empName} — ${months[month]} ${year}`);
              }}>
                Save Attendance
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Attendance;
