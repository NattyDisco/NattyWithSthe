import { useState, useEffect, useCallback } from "react";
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
import { useEmployees } from "@/context/EmployeeContext";
import { EmployeeSearchSelect } from "@/components/EmployeeSearchSelect";
import { AttendanceStatus, statusConfig } from "@/data/mockData";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Save, Loader2, CheckCircle2, RotateCcw, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { getPublicHolidays, type HolidayInfo } from "@/lib/holidays";

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const statusCycle: (AttendanceStatus | null)[] = [null, 'P', 'A', 'S', 'L', 'H'];

const AttendanceCalendar = () => {
  const { employees, companyId } = useEmployees();
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth().toString());
  const [attendance, setAttendance] = useState<Record<string, Record<string, AttendanceStatus | null>>>({});
  const [holidays, setHolidays] = useState<HolidayInfo[]>([]);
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

  const loadHolidays = useCallback(async () => {
    if (!companyId) return;
    try {
      const data = await getPublicHolidays(companyId, year);
      setHolidays(data);
    } catch (err) {
      console.error('Failed to load holidays:', err);
    }
  }, [companyId, year]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  useEffect(() => {
    loadHolidays();
  }, [loadHolidays]);

  const toggleStatus = (day: number) => {
    if (!selectedEmployee) return;
    const key = getKey(selectedEmployee, month, year);
    const dayKey = `${day}`;
    const currentMonthData = attendance[key] || {};
    const existing = currentMonthData[dayKey];
    const current = existing || (isHoliday(day) ? 'H' : null);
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
    const existing = attendance[key]?.[`${day}`];
    if (existing) return existing;
    if (isHoliday(day)) return 'H';
    return null;
  };

  const isSunday = (day: number) => new Date(year, month, day).getDay() === 0;

  const isHoliday = (day: number): boolean => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return holidays.some(h => h.holiday_date === dateStr);
  };

  const getHolidayName = (day: number): string | undefined => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return holidays.find(h => h.holiday_date === dateStr)?.holiday_name;
  };

  const markAllAs = (status: AttendanceStatus) => {
    if (!selectedEmployee) return;
    const key = getKey(selectedEmployee, month, year);
    const monthData: Record<string, AttendanceStatus | null> = {};
    for (let d = 1; d <= daysInMonth; d++) {
      if (isHoliday(d) || (status === 'P' && isSunday(d))) {
        monthData[`${d}`] = 'H';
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

    const records: { employee_id: string; user_id: string; date: string; status: string; company_id: string }[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dayKey = `${d}`;
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const existingStatus = monthData[dayKey];
      if (existingStatus) {
        records.push({
          employee_id: selectedEmployee,
          user_id: user.id,
          date: dateStr,
          status: existingStatus,
          company_id: companyId,
        });
      } else if (isHoliday(d)) {
        records.push({
          employee_id: selectedEmployee,
          user_id: user.id,
          date: dateStr,
          status: 'H',
          company_id: companyId,
        });
      }
    }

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
    H: Object.values(monthData).filter(s => s === 'H').length + Array.from({ length: daysInMonth }, (_, i) => i + 1).filter(d => isHoliday(d) && !monthData[`${d}`]).length,
    total: Object.values(monthData).filter(s => s !== null).length + Array.from({ length: daysInMonth }, (_, i) => i + 1).filter(d => isHoliday(d) && !monthData[`${d}`]).length,
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-4 md:grid-cols-3">
              <div>
              <label className="text-sm font-medium mb-2 block">Employee</label>
              <EmployeeSearchSelect
                value={selectedEmployee}
                onValueChange={setSelectedEmployee}
                placeholder="Select employee"
                label=""
              />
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
      <div className="flex flex-wrap gap-2 sm:gap-3">
        {(Object.entries(statusConfig) as [AttendanceStatus, typeof statusConfig['P']][]).map(([key, cfg]) => (
          <div key={key} className={cn("flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium", cfg.bg, cfg.color)}>
            <span className="font-bold">{key}</span> = {cfg.label}
          </div>
        ))}
        <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium bg-destructive/10 text-destructive">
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
                <CardContent className="py-2 sm:py-3 px-2 sm:px-4 text-center">
                  <p className="text-[10px] sm:text-xs text-muted-foreground">{item.label}</p>
                  <p className={cn(
                    "text-xl sm:text-2xl font-bold",
                    item.key !== 'total' && statusConfig[item.key as AttendanceStatus]?.color,
                    item.key === 'total' && "text-foreground"
                  )}>{item.count}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Quick actions */}
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            <span className="text-xs sm:text-sm font-medium text-muted-foreground self-center mr-1 w-full sm:w-auto mb-1 sm:mb-0">Quick fill:</span>
            {(Object.entries(statusConfig) as [AttendanceStatus, typeof statusConfig['P']][]).map(([s, cfg]) => (
              <Button key={s} variant="outline" size="sm" onClick={() => markAllAs(s)} className={cn(cfg.color, "border-current/20 h-8 sm:h-9 text-xs sm:text-sm")}>
                <CheckCircle2 className="h-3 w-3 sm:h-3.5 sm:w-3.5 mr-1" /> All {cfg.label}
              </Button>
            ))}
            <Button variant="outline" size="sm" onClick={clearAll} className="h-8 sm:h-9 text-xs sm:text-sm">
              <RotateCcw className="h-3 w-3 sm:h-3.5 sm:w-3.5 mr-1" /> Clear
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
              <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
                {dayNames.map(d => (
                  <div key={d} className={cn("text-center text-[10px] sm:text-xs font-semibold py-1.5 sm:py-2", d === 'Sun' && "text-destructive")}>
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
                  const holiday = isHoliday(day);
                  const holidayName = getHolidayName(day);
                  const cfg = status ? statusConfig[status] : null;
                  const isToday = new Date().getFullYear() === year && new Date().getMonth() === month && new Date().getDate() === day;
                  return (
                    <button
                      key={day}
                      onClick={() => toggleStatus(day)}
                      title={holidayName ? `${holidayName}\n${new Date(year, month, day).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}` : undefined}
                      className={cn(
                        "relative p-1 sm:p-2 rounded-md border text-center transition-all hover:ring-2 hover:ring-ring/30 min-h-[40px] sm:min-h-[60px] flex flex-col items-center justify-center gap-0.5 sm:gap-1",
                        holiday && !status && "bg-accent/10 border-accent/30",
                        sunday && !status && !holiday && "bg-destructive/8 border-destructive/25",
                        cfg && cn(cfg.bg, "border-transparent"),
                        holiday && status && "border-accent/40",
                        isToday && "ring-2 ring-primary/50"
                      )}
                    >
                      <span className={cn("text-xs sm:text-sm font-medium", sunday && "text-destructive", isToday && "text-primary font-bold")}>{day}</span>
                      {status && (
                        <Badge variant="outline" className={cn("text-[10px] sm:text-xs px-1 sm:px-1.5 py-0", cfg?.color, "border-current/30")}>
                          {status}
                        </Badge>
                      )}
                      {holiday && !status && (
                        <span className="text-[9px] sm:text-[10px] text-accent font-medium">H</span>
                      )}
                      {sunday && !status && !holiday && <span className="text-[9px] sm:text-[10px] text-destructive">Sun</span>}
                      {holidayName && holiday && !status && (
                        <span className="text-[8px] sm:text-[9px] text-accent/80 leading-tight line-clamp-1">{holidayName}</span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-col sm:flex-row justify-end gap-2">
                <Button onClick={saveAttendance} disabled={saving} className="w-full sm:w-auto">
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
