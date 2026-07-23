import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useEmployees } from "@/context/EmployeeContext";
import { AttendanceStatus, statusConfig } from "@/data/mockData";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Save, Loader2, CheckCircle2, RotateCcw } from "lucide-react";
import { toast } from "sonner";

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const statusCycle: (AttendanceStatus | null)[] = [null, 'P', 'A', 'S', 'L', 'H'];

const AttendanceCalendar = () => {
  const { employees, companyId } = useEmployees();
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth().toString());
  const [attendance, setAttendance] = useState<Record<string, Record<string, AttendanceStatus | null>>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const year = parseInt(selectedYear);
  const month = parseInt(selectedMonth);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const getKey = (empId: string, m: number, y: number) => `${empId}-${y}-${m}`;
  const years = Array.from({ length: 11 }, (_, i) => (2020 + i).toString());
  const showCalendar = selectedEmployee && selectedYear && selectedMonth !== '';

  // Load attendance from DB when employee/month/year changes
  const loadAttendance = useCallback(async () => {
    if (!selectedEmployee || !companyId) return;
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const startDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
      const endDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

      const { data, error } = await supabase
        .from('attendance')
        .select('date, status')
        .eq('company_id', companyId)
        .eq('employee_id', selectedEmployee)
        .gte('date', startDate)
        .lte('date', endDate);

      if (error) throw error;

      const key = getKey(selectedEmployee, month, year);
      const monthData: Record<string, AttendanceStatus | null> = {};
      data?.forEach(record => {
        const day = new Date(record.date).getDate();
        monthData[`${day}`] = record.status as AttendanceStatus;
      });

      setAttendance(prev => ({ ...prev, [key]: monthData }));
    } catch (err) {
      console.error('Failed to load attendance:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedEmployee, month, year, daysInMonth]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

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

  const markAllAs = (status: AttendanceStatus) => {
    if (!selectedEmployee) return;
    const key = getKey(selectedEmployee, month, year);
    const monthData: Record<string, AttendanceStatus | null> = {};
    for (let d = 1; d <= daysInMonth; d++) {
      if (status === 'P' && isSunday(d)) {
        monthData[`${d}`] = 'H'; // Auto-mark Sundays as Holiday
      } else {
        monthData[`${d}`] = status;
      }
    }
    setAttendance(prev => ({ ...prev, [key]: monthData }));
    toast.info(`All days marked as ${statusConfig[status].label}`);
  };

  const clearAll = () => {
    if (!selectedEmployee) return;
    const key = getKey(selectedEmployee, month, year);
    setAttendance(prev => ({ ...prev, [key]: {} }));
    toast.info("Attendance cleared");
  };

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

    setSaving(true);
    try {
      for (const record of records) {
        const { error } = await supabase
          .from('attendance')
          .upsert({ ...record, company_id: companyId }, { onConflict: 'employee_id,date' })
          .select();
        if (error) {
          await supabase.from('attendance').insert({ ...record, company_id: companyId });
        }
      }
      toast.success(`Attendance saved for ${empName} — ${months[month]} ${year}`);
    } catch (err) {
      toast.error("Failed to save attendance");
    } finally {
      setSaving(false);
    }
  };

  // Summary counts for current month
  const key = getKey(selectedEmployee, month, year);
  const monthData = attendance[key] || {};
  const summary = {
    P: Object.values(monthData).filter(s => s === 'P').length,
    A: Object.values(monthData).filter(s => s === 'A').length,
    S: Object.values(monthData).filter(s => s === 'S').length,
    L: Object.values(monthData).filter(s => s === 'L').length,
    H: Object.values(monthData).filter(s => s === 'H').length,
    total: Object.values(monthData).filter(s => s !== null).length,
  };

  return (
    <div className="space-y-4">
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
        <>
          {/* Summary strip */}
          <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
            {([
              { key: 'P', label: 'Present', count: summary.P },
              { key: 'A', label: 'Absent', count: summary.A },
              { key: 'S', label: 'Sick', count: summary.S },
              { key: 'L', label: 'Leave', count: summary.L },
              { key: 'H', label: 'Holiday', count: summary.H },
              { key: 'total', label: 'Marked', count: summary.total },
            ] as const).map(item => (
              <Card key={item.key}>
                <CardContent className="py-3 px-4 text-center">
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className={cn(
                    "text-2xl font-bold",
                    item.key !== 'total' && statusConfig[item.key as AttendanceStatus]?.color,
                    item.key === 'total' && "text-foreground"
                  )}>{item.count}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Quick actions */}
          <div className="flex flex-wrap gap-2">
            <span className="text-sm font-medium text-muted-foreground self-center mr-1">Quick fill:</span>
            {(Object.entries(statusConfig) as [AttendanceStatus, typeof statusConfig['P']][]).map(([s, cfg]) => (
              <Button key={s} variant="outline" size="sm" onClick={() => markAllAs(s)} className={cn(cfg.color, "border-current/20")}>
                <CheckCircle2 className="h-3 w-3 mr-1" /> All {cfg.label}
              </Button>
            ))}
            <Button variant="outline" size="sm" onClick={clearAll}>
              <RotateCcw className="h-3 w-3 mr-1" /> Clear
            </Button>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between">
                <span>{months[month]} {year} — {employees.find(e => e.id === selectedEmployee)?.name}</span>
                {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
              </CardTitle>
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
                  const isToday = new Date().getFullYear() === year && new Date().getMonth() === month && new Date().getDate() === day;
                  return (
                    <button
                      key={day}
                      onClick={() => toggleStatus(day)}
                      className={cn(
                        "relative p-2 rounded-md border text-center transition-all hover:ring-2 hover:ring-ring/30 min-h-[60px] flex flex-col items-center justify-center gap-1",
                        sunday && !status && "bg-destructive/8 border-destructive/25",
                        cfg && cn(cfg.bg, "border-transparent"),
                        isToday && "ring-2 ring-primary/50"
                      )}
                    >
                      <span className={cn("text-sm font-medium", sunday && "text-destructive", isToday && "text-primary font-bold")}>{day}</span>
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
                <Button onClick={saveAttendance} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                  {saving ? "Saving..." : "Save Attendance"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default AttendanceCalendar;
