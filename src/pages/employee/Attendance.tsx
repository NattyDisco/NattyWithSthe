import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/employee/PageHeader";
import { StatCard, SectionCard } from "@/components/employee/StatCard";
import { AttendanceCalendar } from "@/components/employee/AttendanceCalendar";
import { ReportExportBar } from "@/components/employee/ReportExportBar";
import { useEmployeeSession, clearEmployeeSession } from "@/hooks/useEmployeeSession";
import {
  fetchAttendanceRange,
  fetchAttendancePage,
  fetchEmployeeById,
  type AttendanceRow,
  STATUS_LABEL,
  STATUS_COLORS,
} from "@/lib/employeeApi";
import {
  CalendarDays, ChevronLeft, ChevronRight, Search, CalendarCheck, CalendarX,
  Clock, Filter, RotateCcw, CalendarOff,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import attendanceBg from "@/assets/dashboard-hero.jpg";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const YEARS = Array.from({ length: 2050 - 2010 + 1 }, (_, i) => 2010 + i);
const STATUS_OPTIONS = ["all", "P", "A", "L", "S", "H"];

const fmtTime = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—");
const toDateOnly = (d: Date) => d.toISOString().split("T")[0];

export default function EmployeeAttendance() {
  const { session, setSession } = useEmployeeSession();
  const navigate = useNavigate();
  const empId = session?.id;

  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [records, setRecords] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  // Full history (paginated / lazy)
  const [history, setHistory] = useState<AttendanceRow[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [oldestLoaded, setOldestLoaded] = useState<string | undefined>();

  // Validate session on mount
  useEffect(() => {
    if (!empId) { navigate("/auth"); return; }
    (async () => {
      try {
        const emp = await fetchEmployeeById(empId);
        if (!emp) { clearEmployeeSession(); navigate("/auth"); }
      } catch { /* keep existing session */ }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empId]);

  const lastDayOfMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const rangeFrom = customFrom || `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-01`;
  const rangeTo = customTo || `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${lastDayOfMonth}`;

  const loadMonth = async () => {
    if (!empId || !session?.company_id) return;
    setLoading(true);
    try {
      const data = await fetchAttendanceRange(empId, session.company_id, rangeFrom, rangeTo);
      setRecords(data);
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || "Failed to load attendance");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMonth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empId, viewYear, viewMonth, customFrom, customTo]);

  const loadHistory = async (reset = false) => {
    if (!empId || !session?.company_id) return;
    setHistoryLoading(true);
    try {
      const data = await fetchAttendancePage(empId, session.company_id, 50, reset ? undefined : oldestLoaded);
      if (reset) {
        setHistory(data);
        setOldestLoaded(data.length ? data[data.length - 1].date : undefined);
      } else {
        setHistory((prev) => [...prev, ...data]);
        setOldestLoaded(data.length ? data[data.length - 1].date : oldestLoaded);
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to load history");
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadHistory(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empId]);

  const filteredMonth = useMemo(() => {
    return records.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (search && !r.date.includes(search)) return false;
      return true;
    });
  }, [records, statusFilter, search]);

  const summary = useMemo(() => {
    let present = 0, absent = 0, sick = 0, leave = 0, hours = 0;
    for (const r of filteredMonth) {
      hours += r.hours_worked || 0;
      if (r.status === "P") present++;
      else if (r.status === "A") absent++;
      else if (r.status === "S") sick++;
      else if (r.status === "L") leave++;
    }
    return { present, absent, sick, leave, hours: Math.round(hours) };
  }, [filteredMonth]);

  const shiftMonth = (delta: number) => {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m < 0) { m = 11; y--; }
    if (m > 11) { m = 0; y++; }
    setViewMonth(m);
    setViewYear(y);
  };
  const shiftYear = (delta: number) => setViewYear((y) => Math.min(2050, Math.max(2010, y + delta)));

  const resetFilters = () => {
    setStatusFilter("all");
    setSearch("");
    setCustomFrom("");
    setCustomTo("");
  };

  const reportRows = filteredMonth.map((r) => [
    r.date,
    STATUS_LABEL[r.status] || r.status,
    fmtTime(r.check_in),
    fmtTime(r.check_out),
    r.hours_worked ?? "—",
    r.notes || "—",
  ]);

  if (!session) return null;

  return (
    <div className="relative">
      {/* Full-screen background */}
      <div
        className="fixed inset-0 z-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${attendanceBg})` }}
        aria-hidden="true"
      />
      <div className="fixed inset-0 z-0 bg-black/40" aria-hidden="true" />

      <div className="relative z-10 space-y-6 rounded-2xl border border-border/50 bg-background/75 backdrop-blur-sm p-4 sm:p-6">
      <PageHeader
        title="My Attendance"
        subtitle="View your complete attendance history. You are in read-only mode."
        icon={CalendarDays}
        actions={
          <ReportExportBar
            title={`Attendance Report — ${session.name}`}
            fileName={`attendance-${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`}
            columns={["Date", "Status", "Check In", "Check Out", "Hours", "Notes"]}
            rows={reportRows}
            summaryHtml={`Employee: <b>${session.name}</b> (${session.employee_id || "—"})<br/>Period: ${rangeFrom} to ${rangeTo}`}
          />
        }
      />

      {/* Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end gap-3 flex-wrap bg-card border border-border/60 rounded-xl p-4">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" onClick={() => shiftYear(-1)} title="Previous Year"><ChevronLeft className="h-4 w-4" /></Button>
          <Button variant="outline" size="icon" onClick={() => shiftMonth(-1)} title="Previous Month"><ChevronLeft className="h-4 w-4" /></Button>
          <Select value={String(viewMonth)} onValueChange={(v) => setViewMonth(Number(v))}>
            <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
            <SelectContent>{MONTHS.map((m, i) => <SelectItem key={m} value={String(i)}>{m}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={String(viewYear)} onValueChange={(v) => setViewYear(Number(v))}>
            <SelectTrigger className="w-[100px]"><SelectValue /></SelectTrigger>
            <SelectContent>{YEARS.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => shiftMonth(1)} title="Next Month"><ChevronRight className="h-4 w-4" /></Button>
          <Button variant="outline" size="icon" onClick={() => shiftYear(1)} title="Next Year"><ChevronRight className="h-4 w-4" /></Button>
          <Button variant="default" size="sm" onClick={() => { setViewYear(today.getFullYear()); setViewMonth(today.getMonth()); setCustomFrom(""); setCustomTo(""); }} className="gap-1.5">
            <RotateCcw className="h-4 w-4" /> Today
          </Button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-8 w-[150px]" placeholder="Search date" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((s) => <SelectItem key={s} value={s}>{s === "all" ? "All Status" : STATUS_LABEL[s] || s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input type="date" className="w-[150px]" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} placeholder="From" />
          <Input type="date" className="w-[150px]" value={customTo} onChange={(e) => setCustomTo(e.target.value)} placeholder="To" />
          <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1"><Filter className="h-4 w-4" /> Reset</Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Present" value={summary.present} icon={CalendarCheck} color="#22c55e" />
        <StatCard label="Absent" value={summary.absent} icon={CalendarX} color="#ef4444" />
        <StatCard label="Sick / Leave" value={summary.sick + summary.leave} icon={CalendarOff} color="#eab308" />
        <StatCard label="Hours" value={`${summary.hours}h`} icon={Clock} color="#3b82f6" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <SectionCard title={`Calendar — ${MONTHS[viewMonth]} ${viewYear}`} icon={CalendarDays}>
            <AttendanceCalendar year={viewYear} month={viewMonth} records={filteredMonth} />
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-4 text-[11px] text-muted-foreground">
              {Object.entries(STATUS_COLORS).map(([k, c]) => (
                <span key={k} className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c }} />
                  {STATUS_LABEL[k] || k}
                </span>
              ))}
            </div>
          </SectionCard>
        </div>

        {/* Month table */}
        <SectionCard title="This Period" icon={CalendarDays}>
          <div className="max-h-[420px] overflow-y-auto -mx-2 px-2">
            {filteredMonth.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">No records in this period.</p>
            ) : (
              <div className="space-y-1.5">
                {filteredMonth.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2 text-sm">
                    <span className="font-medium">{new Date(r.date).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>
                    <Badge
                      className="text-white border-transparent"
                      style={{ backgroundColor: STATUS_COLORS[r.status] || "#9ca3af" }}
                    >
                      {STATUS_LABEL[r.status] || r.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground tabular-nums">{r.hours_worked ? `${r.hours_worked}h` : ""}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </SectionCard>
      </div>

      {/* Full history */}
      <SectionCard
        title="Full Attendance History"
        icon={Clock}
        action={
          <Button variant="outline" size="sm" onClick={() => loadHistory(false)} disabled={historyLoading}>
            {historyLoading ? "Loading..." : "Load more"}
          </Button>
        }
      >
        <div className="rounded-lg border border-border/60 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Check In</TableHead>
                <TableHead>Check Out</TableHead>
                <TableHead>Hours</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.length === 0 && (
                <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">No attendance records.</TableCell></TableRow>
              )}
              {history.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{new Date(r.date).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Badge className="text-white border-transparent" style={{ backgroundColor: STATUS_COLORS[r.status] || "#9ca3af" }}>
                      {STATUS_LABEL[r.status] || r.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">{fmtTime(r.check_in)}</TableCell>
                  <TableCell className="tabular-nums">{fmtTime(r.check_out)}</TableCell>
                  <TableCell className="tabular-nums">{r.hours_worked ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </SectionCard>
      </div>
    </div>
  );
}
