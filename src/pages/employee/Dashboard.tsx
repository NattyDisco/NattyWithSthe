import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/employee/PageHeader";
import { StatCard, SectionCard } from "@/components/employee/StatCard";
import { AttendanceCalendar } from "@/components/employee/AttendanceCalendar";
import { useEmployeeSession, clearEmployeeSession } from "@/hooks/useEmployeeSession";
import {
  fetchAttendanceRange,
  fetchMyLeaves,
  fetchAnnouncements,
  fetchEmployeeById,
  computeLeaveBalance,
  type AttendanceRow,
  type LeaveRow,
  type AnnouncementRow,
  type EmployeeProfile,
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

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const YEARS = Array.from({ length: 2050 - 2010 + 1 }, (_, i) => 2010 + i);

function computeStats(records: AttendanceRow[]) {
  let present = 0, absent = 0, sick = 0, leave = 0, holiday = 0;
  let hours = 0, overtime = 0;
  for (const r of records) {
    hours += r.hours_worked || 0;
    const h = r.hours_worked || 0;
    if (h > 8) overtime += h - 8;
    const s = r.status;
    if (s === "P") present++;
    else if (s === "A") absent++;
    else if (s === "S") sick++;
    else if (s === "L") leave++;
    else if (s === "H") holiday++;
  }
  const total = present + absent + sick + leave + holiday;
  const attendanceRate = total > 0 ? Math.round((present / total) * 100) : 0;
  return {
    present,
    absent,
    sick,
    leave,
    holiday,
    hours: Math.round(hours),
    overtime: Math.round(overtime),
    attendanceRate,
  };
}

export default function EmployeeDashboard() {
  const { session } = useEmployeeSession();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<EmployeeProfile | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [clock, setClock] = useState(new Date());

  const empId = session?.id;
  const today = new Date();

  // Filter state
  const [filterMode, setFilterMode] = useState<"month" | "custom">("month");
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  // Derived date range
  const rangeFrom = filterMode === "custom" && customFrom
    ? customFrom
    : `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-01`;
  const lastDay = filterMode === "custom" && customTo
    ? customTo
    : `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${new Date(viewYear, viewMonth + 1, 0).getDate()}`;
  const rangeTo = lastDay;

  useEffect(() => {
    if (!empId) {
      navigate("/auth");
      return;
    }
    const tick = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(tick);
  }, [empId, navigate]);

  // Validate session
  useEffect(() => {
    if (!empId || !session?.company_id) return;
    (async () => {
      try {
        const emp = await fetchEmployeeById(empId, session.company_id);
        if (!emp) { clearEmployeeSession(); navigate("/auth"); }
      } catch { /* ignore */ }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empId, session?.company_id]);

  // Fetch attendance based on selected filter
  useEffect(() => {
    if (!empId) return;
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [prof, att, lv, ann] = await Promise.all([
          fetchEmployeeById(empId, session!.company_id!),
          fetchAttendanceRange(empId, session!.company_id!, `${today.getFullYear()}-01-01`, `${today.getFullYear()}-12-31`),
          fetchMyLeaves(empId, session!.company_id!),
          fetchAnnouncements(session!.company_id!, 8),
        ]);
        if (!active) return;
        setProfile(prof);
        setAttendance(att);
        setLeaves(lv);
        setAnnouncements(ann);
      } catch (e) {
        console.error(e);
        toast.error("Failed to load dashboard data");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [empId, rangeFrom, rangeTo]);

  const stats = useMemo(() => computeStats(attendance), [attendance]);

  const balance = useMemo(() => computeLeaveBalance(leaves), [leaves]);

  // Calendar shows the selected month
  const calendarYear = filterMode === "custom" ? today.getFullYear() : viewYear;
  const calendarMonth = filterMode === "custom" ? today.getMonth() : viewMonth;

  if (!session) return null;

  return (
    <PageBackground variant="employee-dashboard">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Employee Dashboard</h1>
            <p className="text-muted-foreground">Your personal overview and quick actions.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        </div>
      {/* Welcome + profile */}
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

      {/* Filter bar */}
      <SectionCard
        title="Attendance Period"
        icon={CalendarRange}
        className="!bg-card"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => { setFilterMode("month"); setViewMonth(today.getMonth()); setViewYear(today.getFullYear()); }} className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" /> This Month
            </Button>
            <Button variant="outline" size="sm" onClick={() => { setFilterMode("month"); setViewMonth(0); setViewYear(today.getFullYear()); }} className="gap-1.5">
              This Year
            </Button>
            <Button variant="outline" size="sm" onClick={() => { setFilterMode("custom"); setCustomFrom(""); setCustomTo(""); }} className="gap-1.5">
              All Time
            </Button>
          </div>
        }
      >
        <div className="flex flex-col sm:flex-row gap-3 items-end flex-wrap">
          <div className="grid grid-cols-2 gap-3 flex-1 min-w-[240px]">
            <div className="space-y-1">
              <Label className="text-xs">Period Mode</Label>
              <Select value={filterMode} onValueChange={(v) => setFilterMode(v as "month" | "custom")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="month">By Month</SelectItem>
                  <SelectItem value="custom">Custom Range</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {filterMode === "month" ? (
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
            ) : (
              <>
                <div className="space-y-1">
                  <Label className="text-xs">From</Label>
                  <Input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">To</Label>
                  <Input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
                </div>
              </>
            )}
          </div>
          <div className="text-xs text-muted-foreground">
            {filterMode === "custom" && !customFrom && !customTo
              ? "Showing all-time records"
              : `Range: ${rangeFrom} → ${rangeTo}`}
          </div>
        </div>
      </SectionCard>

      {/* Stats */}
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
        {/* Calendar */}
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
            <AttendanceCalendar year={calendarYear} month={calendarMonth} records={attendance} />
            <Legend />
          </SectionCard>
        </div>

        {/* Leave balance + quick links */}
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

      {/* Announcements */}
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
