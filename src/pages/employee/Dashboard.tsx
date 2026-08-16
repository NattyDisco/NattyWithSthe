import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { StatCard, SectionCard } from "@/components/employee/StatCard";
import { AttendanceCalendar } from "@/components/employee/AttendanceCalendar";
import { useEmployeeSession, clearEmployeeSession } from "@/hooks/useEmployeeSession";
import {
  fetchAttendanceRange,
  fetchMyLeavesInRange,
  fetchAnnouncements,
  fetchEmployeeById,
  computeLeaveBalance,
  fetchHolidaysInRange,
  type AttendanceRow,
  type LeaveRow,
  type AnnouncementRow,
  type EmployeeProfile,
  type HolidayInfo,
  STATUS_COLORS,
} from "@/lib/employeeApi";
import {
  CalendarCheck,
  CalendarX,
  Clock,
  UserCheck,
  Megaphone,
  CalendarOff,
  ArrowRight,
  ArrowLeft,
  CalendarDays,
  FileText,
  CalendarRange,
  RotateCcw,
  Search,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Link } from "react-router-dom";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageBackground } from "@/components/PageBackground";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const YEARS = Array.from({ length: 2050 - 2010 + 1 }, (_, i) => 2010 + i);

type PeriodMode = "month" | "year" | "all" | "custom";

interface SelectedPeriod {
  mode: PeriodMode;
  fromDate: string;
  toDate: string;
  label: string;
}

const today = new Date();
const todayStr = today.toISOString().split("T")[0];

const defaultMonthPeriod = (): SelectedPeriod => {
  const y = today.getFullYear();
  const m = today.getMonth();
  const from = `${y}-${String(m + 1).padStart(2, "0")}-01`;
  const to = `${y}-${String(m + 1).padStart(2, "0")}-${new Date(y, m + 1, 0).getDate()}`;
  return { mode: "month", fromDate: from, toDate: to, label: `${MONTHS[m]} ${y}` };
};

const defaultAllTimePeriod = (): SelectedPeriod => {
  return { mode: "all", fromDate: "2000-01-01", toDate: todayStr, label: "All Time" };
};

function buildPeriod(mode: PeriodMode, viewMonth?: number, viewYear?: number, customFrom?: string, customTo?: string): SelectedPeriod {
  const y = viewYear ?? today.getFullYear();
  const m = viewMonth ?? today.getMonth();

  if (mode === "all") {
    return defaultAllTimePeriod();
  }

  if (mode === "custom") {
    if (!customFrom || !customTo) {
      // No custom dates set yet — return a default month period but mark as custom
      const defaultP = defaultMonthPeriod();
      return { ...defaultP, mode: "custom", label: "Custom Range" };
    }
    const from = new Date(customFrom + "T00:00:00");
    const to = new Date(customTo + "T00:00:00");
    if (from > to) {
      const defaultP = defaultMonthPeriod();
      return { ...defaultP, mode: "custom" as PeriodMode, label: "Invalid range" };
    }
    return {
      mode: "custom",
      fromDate: customFrom,
      toDate: customTo,
      label: `Custom Range: ${formatDateShort(customFrom)} → ${formatDateShort(customTo)}`,
    };
  }

  if (mode === "year") {
    const from = `${y}-01-01`;
    const to = `${y}-12-31`;
    return { mode: "year", fromDate: from, toDate: to, label: `${y}` };
  }

  // Default: month mode
  const from = `${y}-${String(m + 1).padStart(2, "0")}-01`;
  const to = `${y}-${String(m + 1).padStart(2, "0")}-${new Date(y, m + 1, 0).getDate()}`;
  return { mode: "month", fromDate: from, toDate: to, label: `${MONTHS[m]} ${y}` };
}

function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

const toLocalDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function computeStats(records: AttendanceRow[], period: SelectedPeriod, holidays: HolidayInfo[] = [], leaves: LeaveRow[] = []) {
  const { fromDate, toDate, mode } = period;
  const now = new Date();
  const todayDateStr = toLocalDate(now);

  const periodRecords = records.filter(r => r.date >= fromDate && r.date <= toDate);

  const byDate = new Map<string, AttendanceRow>();
  for (const r of periodRecords) byDate.set(r.date, r);

  const start = new Date(fromDate + "T00:00:00");
  const end = new Date(toDate + "T00:00:00");
  const nonWorkingHolidays = new Set(
    holidays.filter(h => !h.is_working_day).map(h => h.holiday_date)
  );
  const workingHolidays = new Set(
    holidays.filter(h => h.is_working_day).map(h => h.holiday_date)
  );
  const holidaySet = new Set(holidays.map(h => h.holiday_date));
  const weekendDays = [0, 6];

  const leaveDateSet = new Set<string>();
  for (const leave of leaves) {
    if (leave.status !== "approved") continue;
    const leaveStart = new Date(leave.start_date + "T00:00:00");
    const leaveEnd = new Date(leave.end_date + "T00:00:00");
    const overlapStart = leaveStart > start ? leaveStart : start;
    const overlapEnd = leaveEnd < end ? leaveEnd : end;
    if (overlapStart > overlapEnd) continue;

    const cur = new Date(overlapStart);
    while (cur <= overlapEnd) {
      leaveDateSet.add(toLocalDate(cur));
      cur.setDate(cur.getDate() + 1);
    }
  }

  let present = 0, absent = 0, sick = 0, annualLeave = 0, sickLeaveDays = 0, holidayCount = 0;
  let hours = 0, overtime = 0;
  let applicableWorkingDays = 0;

  const current = new Date(start);
  while (current <= end) {
    const dateStr = toLocalDate(current);
    const dow = current.getDay();
    const isWeekend = weekendDays.includes(dow);
    const isNonWorkingHoliday = nonWorkingHolidays.has(dateStr);
    const isWorkingHoliday = workingHolidays.has(dateStr);
    const isHoliday = holidaySet.has(dateStr);
    const isFuture = dateStr > todayDateStr;
    const rec = byDate.get(dateStr);

    if (mode !== "all" && isFuture) {
      current.setDate(current.getDate() + 1);
      continue;
    }

    const isWorkingDay = !isWeekend && (!isHoliday || isWorkingHoliday);
    if (isWorkingDay && !isFuture) {
      applicableWorkingDays++;
    }

    if (rec) {
      hours += rec.hours_worked || 0;
      const h = rec.hours_worked || 0;
      if (h > 8) overtime += h - 8;
      const s = rec.status;
      if (s === "P") present++;
      else if (s === "A") absent++;
      else if (s === "S") sick++;
      else if (s === "L") annualLeave++;
      else if (s === "H") holidayCount++;
    } else {
      const leaveRec = leaves.find(
        l => l.status === "approved" &&
        l.start_date <= dateStr &&
        l.end_date >= dateStr
      );
      if (leaveDateSet.has(dateStr)) {
        if (leaveRec && leaveRec.type === "sick") {
          sickLeaveDays++;
        } else {
          annualLeave++;
        }
      } else if (isNonWorkingHoliday && !isFuture) {
        holidayCount++;
      } else if (isWorkingHoliday && !isFuture) {
        holidayCount++;
      }
    }

    current.setDate(current.getDate() + 1);
  }

  const sickCount = Math.max(sick, sickLeaveDays);

  const attendanceRate = applicableWorkingDays > 0
    ? Math.round(((present + annualLeave) / applicableWorkingDays) * 100)
    : 0;

  return {
    present,
    absent,
    sick: sickCount,
    annualLeave,
    holiday: holidayCount,
    hours: Math.round(hours),
    overtime: Math.round(overtime),
    attendanceRate,
    totalRecords: periodRecords.length,
    applicableWorkingDays,
  };
}

export default function EmployeeDashboard() {
  const { session } = useEmployeeSession();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<EmployeeProfile | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [holidays, setHolidays] = useState<HolidayInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [clock, setClock] = useState(new Date());

  const empId = session?.id;
  const companyId = session?.company_id;

  const [periodMode, setPeriodMode] = useState<PeriodMode>("month");
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const [selectedPeriod, setSelectedPeriod] = useState<SelectedPeriod>(() => defaultMonthPeriod());
  const [pendingCustomFrom, setPendingCustomFrom] = useState("");
  const [pendingCustomTo, setPendingCustomTo] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  useEffect(() => {
    if (!empId) {
      navigate("/auth");
      return;
    }
    const tick = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(tick);
  }, [empId, navigate]);

  useEffect(() => {
    if (!empId || !session?.company_id) return;
    (async () => {
      try {
        const emp = await fetchEmployeeById(empId, session.company_id);
        if (!emp) { clearEmployeeSession(); navigate("/auth"); }
      } catch { /* ignore */ }
    })();
  }, [empId, session?.company_id, navigate]);

  const fetchData = useCallback(async (period: SelectedPeriod) => {
    if (!empId || !companyId) return;
    setLoading(true);
    try {
      const [prof, att, lv, ann, hol] = await Promise.all([
        fetchEmployeeById(empId, companyId),
        fetchAttendanceRange(empId, companyId, period.fromDate, period.toDate),
        fetchMyLeavesInRange(empId, companyId, period.fromDate, period.toDate),
        fetchAnnouncements(companyId, 8),
        fetchHolidaysInRange(companyId, period.fromDate, period.toDate),
      ]);
      setProfile(prof);
      setAttendance(att);
      setLeaves(lv);
      setAnnouncements(ann);
      setHolidays(hol);
    } catch (e) {
      console.error(e);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, [empId, companyId]);

  useEffect(() => {
    if (!empId || !companyId) return;
    const period = buildPeriod(periodMode, viewMonth, viewYear, customFrom, customTo);
    setSelectedPeriod(period);
    fetchData(period);
  }, [empId, companyId, periodMode, viewMonth, viewYear, customFrom, customTo, fetchData]);

  const stats = useMemo(() => computeStats(attendance, selectedPeriod, holidays, leaves), [attendance, selectedPeriod, holidays, leaves]);

  const balance = useMemo(() => computeLeaveBalance(leaves), [leaves]);

  const handlePeriodModeChange = (mode: PeriodMode) => {
    setPeriodMode(mode);
    setCustomError(null);
    if (mode === "all") {
      setCustomFrom("");
      setCustomTo("");
    } else if (mode === "month") {
      setViewMonth(today.getMonth());
      setViewYear(today.getFullYear());
    } else if (mode === "year") {
      setViewYear(today.getFullYear());
    }
  };

  const handleCustomSearch = () => {
    setCustomError(null);
    if (!pendingCustomFrom || !pendingCustomTo) {
      setCustomError("Please select both From and To dates.");
      return;
    }
    const from = new Date(pendingCustomFrom + "T00:00:00");
    const to = new Date(pendingCustomTo + "T00:00:00");
    if (from > to) {
      setCustomError("The \"From\" date cannot be later than the \"To\" date.");
      return;
    }
    setPeriodMode("custom");
    setCustomFrom(pendingCustomFrom);
    setCustomTo(pendingCustomTo);
  };

  const calendarYear = selectedPeriod.mode === "custom" && customFrom && customTo
    ? new Date(customTo + "T00:00:00").getFullYear()
    : selectedPeriod.mode === "year"
      ? viewYear
      : viewYear;
  const calendarMonth = selectedPeriod.mode === "custom" && customFrom && customTo
    ? new Date(customTo + "T00:00:00").getMonth()
    : selectedPeriod.mode === "year"
      ? viewMonth
      : viewMonth;

  const noData = stats.totalRecords === 0 && !loading;

  if (!session) return null;

  return (
    <PageBackground variant="employee-dashboard">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Employee Dashboard</h1>
            <p className="text-muted-foreground">Your personal overview and quick actions.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-500 text-white p-6 shadow-lg">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <Avatar className="h-16 w-16 border-2 border-white/40">
              {profile?.photo_url && <AvatarImage src={profile.photo_url} />}
              <AvatarFallback className="text-xl bg-white/20 text-white">
                {session.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm/relaxed opacity-80">Welcome back,</p>
              <h1 className="text-2xl font-bold truncate">{session.name}</h1>
              <p className="text-sm opacity-90 truncate">
                {session.position || "Employee"} · {session.department || ""}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm opacity-80">{clock.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
              <p className="text-lg font-semibold tabular-nums">{clock.toLocaleTimeString()}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
            <InfoChip label="Employee ID" value={session.employee_id || "—"} />
            <InfoChip label="Branch" value="—" />
            <InfoChip label="Join Date" value={profile?.joinDate || "—"} />
            <InfoChip label="Status" value={profile?.status || "Active"} />
          </div>
        </div>

        <SectionCard
          title="Attendance Period"
          icon={CalendarRange}
          className="!bg-card"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => handlePeriodModeChange("month")} className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" /> This Month
              </Button>
              <Button variant="outline" size="sm" onClick={() => { handlePeriodModeChange("year"); setViewYear(today.getFullYear()); }} className="gap-1.5">
                This Year
              </Button>
              <Button variant="outline" size="sm" onClick={() => handlePeriodModeChange("all")} className="gap-1.5">
                All Time
              </Button>
            </div>
          }
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end flex-wrap">
              <div className="grid grid-cols-2 gap-3 flex-1 min-w-[240px]">
                <div className="space-y-1">
                  <Label className="text-xs">Period Mode</Label>
                  <Select value={periodMode} onValueChange={(v) => handlePeriodModeChange(v as PeriodMode)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="month">By Month</SelectItem>
                      <SelectItem value="year">This Year</SelectItem>
                      <SelectItem value="all">All Time</SelectItem>
                      <SelectItem value="custom">Custom Range</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {periodMode === "month" ? (
                  <>
                    <div className="space-y-1">
                      <Label className="text-xs">Month</Label>
                      <Select value={String(viewMonth)} onValueChange={(v) => setViewMonth(Number(v))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{MONTHS.map((m, i) => <SelectItem key={m} value={String(i)}>{m}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Year</Label>
                      <Select value={String(viewYear)} onValueChange={(v) => setViewYear(Number(v))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{YEARS.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </>
                ) : periodMode === "year" ? (
                  <div className="space-y-1">
                    <Label className="text-xs">Year</Label>
                    <Select value={String(viewYear)} onValueChange={(v) => setViewYear(Number(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{YEARS.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="space-y-1 col-span-2">
                    <Label className="text-xs">Showing all attendance history</Label>
                    <p className="text-xs text-muted-foreground">All records from 2000-01-01 to present.</p>
                  </div>
                )}
              </div>
              <div className="text-xs text-muted-foreground">
                {selectedPeriod.label}
              </div>
            </div>

            {periodMode === "custom" && (
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end flex-wrap">
                <div className="grid grid-cols-2 gap-3 flex-1 min-w-[240px]">
                  <div className="space-y-1">
                    <Label className="text-xs">From</Label>
                    <Input
                      type="date"
                      value={pendingCustomFrom}
                      onChange={(e) => { setPendingCustomFrom(e.target.value); setCustomError(null); }}
                      max={pendingCustomTo || undefined}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">To</Label>
                    <Input
                      type="date"
                      value={pendingCustomTo}
                      onChange={(e) => { setPendingCustomTo(e.target.value); setCustomError(null); }}
                      min={pendingCustomFrom || undefined}
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <Button onClick={handleCustomSearch} className="gap-1.5 h-10">
                    <Search className="h-4 w-4" /> GO
                  </Button>
                  {customError && (
                    <p className="text-[11px] text-destructive max-w-[260px]">{customError}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </SectionCard>

        {loading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-24 bg-muted/50 rounded-xl animate-pulse" />
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 h-64 bg-muted/50 rounded-xl animate-pulse" />
              <div className="space-y-6">
                <div className="h-64 bg-muted/50 rounded-xl animate-pulse" />
                <div className="h-48 bg-muted/50 rounded-xl animate-pulse" />
              </div>
            </div>
          </div>
        ) : noData ? (
          <SectionCard title="Attendance Overview" icon={CalendarCheck}>
            <div className="py-12 text-center text-muted-foreground">
              <CalendarCheck className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm font-medium">No attendance data found</p>
              <p className="text-xs mt-1">There are no attendance records for the selected employee and period.</p>
            </div>
          </SectionCard>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              <StatCard label="Present" value={stats.present} icon={CalendarCheck} color="#22c55e" />
              <StatCard label="Absent" value={stats.absent} icon={CalendarX} color="#ef4444" />
              <StatCard label="Sick" value={stats.sick} icon={CalendarOff} color="#a855f7" />
              <StatCard label="Annual Leave" value={stats.annualLeave} icon={CalendarOff} color="#eab308" />
              <StatCard label="Holiday" value={stats.holiday} icon={CalendarDays} color="#3b82f6" />
              <StatCard label="Working Hours" value={`${stats.hours}h`} icon={Clock} color="#6366f1" />
              <StatCard label="Overtime" value={`${stats.overtime}h`} icon={Clock} color="#ec4899" />
              <StatCard label="Attendance %" value={`${stats.attendanceRate}%`} icon={CalendarCheck} color="#14b8a6" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <SectionCard
                  title={`Attendance Calendar — ${MONTHS[calendarMonth]} ${calendarYear}`}
                  icon={CalendarDays}
                  action={
                    <Link to="/employee/attendance">
                      <Button variant="ghost" size="sm" className="gap-1 text-primary">
                        View all <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  }
                >
                  <AttendanceCalendar year={calendarYear} month={calendarMonth} records={attendance} holidays={holidays} />
                  <Legend />
                </SectionCard>
              </div>

              <div className="space-y-6">
                <SectionCard title="Leave Balance" icon={UserCheck}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex items-center gap-4">
                      <div className="relative h-20 w-20">
                        <svg viewBox="0 0 36 36" className="h-20 w-20 -rotate-90">
                          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="3" />
                          <circle
                            cx="18" cy="18" r="15.9" fill="none" stroke="#22c55e" strokeWidth="3"
                            strokeDasharray={`${(balance.annualRemaining / 21) * 100} 100`}
                            strokeLinecap="round"
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-sm font-bold">{balance.annualRemaining}</span>
                          <span className="text-[9px] text-muted-foreground">days left</span>
                        </div>
                      </div>
                      <div className="text-sm space-y-1">
                        <p className="font-medium">Annual Leave</p>
                        <p><span className="text-muted-foreground">Entitled:</span> 21</p>
                        <p><span className="text-muted-foreground">Used:</span> {balance.annualUsed}</p>
                        <p><span className="text-muted-foreground">Pending:</span> {balance.annualPending}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="relative h-20 w-20">
                        <svg viewBox="0 0 36 36" className="h-20 w-20 -rotate-90">
                          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="3" />
                          <circle
                            cx="18" cy="18" r="15.9" fill="none" stroke="#f97316" strokeWidth="3"
                            strokeDasharray={`${(balance.sickRemaining / 10) * 100} 100`}
                            strokeLinecap="round"
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-sm font-bold">{balance.sickRemaining}</span>
                          <span className="text-[9px] text-muted-foreground">days left</span>
                        </div>
                      </div>
                      <div className="text-sm space-y-1">
                        <p className="font-medium">Sick Leave</p>
                        <p><span className="text-muted-foreground">Entitled:</span> 10</p>
                        <p><span className="text-muted-foreground">Used:</span> {balance.sickUsed}</p>
                        <p><span className="text-muted-foreground">Pending:</span> {balance.sickPending}</p>
                      </div>
                    </div>
                  </div>
                  <Link to="/employee/leave" className="mt-4 block">
                    <Button variant="outline" size="sm" className="w-full gap-1.5">
                      <CalendarOff className="h-4 w-4" /> Manage Leave
                    </Button>
                  </Link>
                </SectionCard>

                <SectionCard title="Quick Links" icon={FileText}>
                  <div className="grid grid-cols-2 gap-2">
                    <QuickLink to="/employee/attendance" icon={CalendarDays} label="Attendance" />
                    <QuickLink to="/employee/documents" icon={FileText} label="Documents" />
                    <QuickLink to="/employee/profile" icon={UserCheck} label="Profile" />
                    <QuickLink to="/employee/notifications" icon={Megaphone} label="Alerts" />
                  </div>
                </SectionCard>
              </div>
            </div>
          </>
        )}

        <SectionCard title="Announcements" icon={Megaphone}
          action={
            <Link to="/employee/notifications">
              <Button variant="ghost" size="sm" className="gap-1 text-primary">See all <ArrowRight className="h-3.5 w-3.5" /></Button>
            </Link>
          }>
          {announcements.length === 0 ? (
            <p className="text-sm text-muted-foreground">No announcements yet.</p>
          ) : (
            <div className="space-y-3">
              {announcements.slice(0, 4).map((a) => (
                <div key={a.id} className="border-l-2 border-primary/40 pl-3">
                  <p className="font-medium text-sm">{a.title}</p>
                  <p className="text-sm text-muted-foreground line-clamp-2">{a.content}</p>
                  <p className="text-[11px] text-muted-foreground/70 mt-0.5">
                    {new Date(a.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </PageBackground>
  );
}

const InfoChip = ({ label, value }: { label: string; value: string }) => (
  <div className="bg-white/10 rounded-lg px-3 py-2">
    <p className="text-[11px] uppercase tracking-wide opacity-70">{label}</p>
    <p className="text-sm font-semibold truncate">{value}</p>
  </div>
);

const Legend = () => (
  <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-4 text-[11px] text-muted-foreground">
    {Object.entries(STATUS_COLORS).map(([k, c]) => (
      <span key={k} className="inline-flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c }} />
        {k.charAt(0).toUpperCase() + k.slice(1).replace("_", " ")}
      </span>
    ))}
  </div>
);

const QuickLink = ({ to, icon: Icon, label }: { to: string; icon: any; label: string }) => (
  <Link to={to}>
    <div className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-border/60 py-3 hover:bg-muted transition-colors">
      <Icon className="h-5 w-5 text-primary" />
      <span className="text-xs font-medium">{label}</span>
    </div>
  </Link>
);
