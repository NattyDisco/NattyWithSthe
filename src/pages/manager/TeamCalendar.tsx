import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useEmployees } from "@/context/EmployeeContext";
import { PageBackground } from "@/components/PageBackground";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { CalendarIcon, ChevronLeft, ChevronRight, Printer, Download, Users, Clock, Search, RotateCcw } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, getDay } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getPublicHolidays } from "@/lib/holidays";

const leaveTypeColors: Record<string, string> = {
  annual: "bg-primary/20 text-primary border-primary/30",
  sick: "bg-warning/20 text-warning border-warning/30",
  compassionate: "bg-destructive/20 text-destructive border-destructive/30",
  maternity: "bg-pink-500/20 text-pink-500 border-pink-500/30",
  paternity: "bg-blue-500/20 text-blue-500 border-blue-500/30",
  unpaid: "bg-muted text-muted-foreground border-muted/30",
  study: "bg-accent/20 text-accent border-accent/30",
  other: "bg-secondary/20 text-secondary border-secondary/30",
};

const statusColors: Record<string, string> = {
  approved: "bg-success/20 text-success border-success/30",
  pending: "bg-warning/20 text-warning border-warning/30",
  rejected: "bg-destructive/20 text-destructive border-destructive/30",
};

interface LeaveRequest {
  id: string;
  employee_id: string;
  employee_name: string;
  department: string;
  type: string;
  start_date: string;
  end_date: string;
  reason: string | null;
  status: string;
  company_id: string;
}

interface DayLeave {
  date: string;
  requests: LeaveRequest[];
}

function TeamCalendarContent() {
  const { employees, companyId } = useEmployees();
  const navigate = useNavigate();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterDept, setFilterDept] = useState("all");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [holidays, setHolidays] = useState<Record<string, string>>({});
  const [empSearch, setEmpSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("leave_requests")
        .select("*")
        .eq("company_id", companyId || "")
        .order("start_date", { ascending: true });

      if (error) throw error;
      setLeaves(data || []);
    } catch (err) {
      console.error("Error fetching leaves:", err);
      toast.error("Failed to load calendar data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
    if (companyId) {
      loadHolidays();
    }
  }, [companyId, currentMonth]);

  const loadHolidays = async () => {
    try {
      if (!companyId) return;
      const data = await getPublicHolidays(companyId, currentMonth.getFullYear());
      const map: Record<string, string> = {};
      data.forEach(h => { map[h.holiday_date] = h.holiday_name; });
      setHolidays(map);
    } catch (err) {
      console.error("Error fetching holidays:", err);
    }
  };

  const departments = useMemo(() => {
    const depts = new Set(leaves.map(l => l.department).filter(Boolean));
    return Array.from(depts).sort();
  }, [leaves]);

  const filteredLeaves = useMemo(() => {
    let result = leaves;
    if (filterDept !== "all") {
      result = result.filter(l => l.department === filterDept);
    }
    if (filterStatus !== "all") {
      result = result.filter(l => l.status === filterStatus);
    }
    if (empSearch) {
      const term = empSearch.toLowerCase();
      result = result.filter(l => l.employee_name.toLowerCase().includes(term));
    }
    return result;
  }, [leaves, filterDept, filterStatus, empSearch]);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const firstDayOfWeek = getDay(monthStart);

  const dayLeavesMap = useMemo(() => {
    const map: Record<string, LeaveRequest[]> = {};
    filteredLeaves.forEach(req => {
      const start = new Date(req.start_date);
      const end = new Date(req.end_date);
      const current = new Date(start);
      while (current <= end) {
        const key = format(current, "yyyy-MM-dd");
        if (!map[key]) map[key] = [];
        map[key].push(req);
        current.setDate(current.getDate() + 1);
      }
    });
    return map;
  }, [filteredLeaves]);

  const selectedDayLeaves = selectedDay ? dayLeavesMap[selectedDay] || [] : [];

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    const rows = filteredLeaves.map(l => [
      l.employee_name,
      l.department,
      l.type,
      l.start_date,
      l.end_date,
      l.status,
    ]);
    const csv = ["Employee,Department,Type,Start,End,Status", ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `team-calendar-${format(currentMonth, "yyyy-MM")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Calendar exported");
  };

  const prevMonth = () => setCurrentMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1));
  const nextMonth = () => setCurrentMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1));

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-success to-accent bg-clip-text text-transparent">Team Calendar</h1>
          <p className="text-muted-foreground">Monthly overview of team leave and absences</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handlePrint} className="gap-1.5 bg-gradient-to-r from-success to-success/80 text-white border-success hover:from-success/90 hover:to-success/70">
            <Printer className="h-4 w-4" /> Print
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport} className="gap-1.5 bg-gradient-to-r from-accent to-accent/80 text-white border-accent hover:from-accent/90 hover:to-accent/70">
            <Download className="h-4 w-4" /> Export
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
            <CalendarIcon className="h-4 w-4" /> Back
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
            <span className="font-semibold text-lg min-w-[160px] text-center">
              {format(currentMonth, "MMMM yyyy")}
            </span>
            <Button variant="outline" size="sm" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-muted-foreground absolute left-2.5 top-2.5" />
            <Input
              placeholder="Search employee..."
              value={empSearch}
              onChange={(e) => setEmpSearch(e.target.value)}
              className="pl-9 w-[200px] h-9"
            />
          </div>

          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center gap-2">
            <Label className="text-xs text-muted-foreground">Department:</Label>
            <Select value={filterDept} onValueChange={setFilterDept}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map(d => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {(empSearch || filterStatus !== "all" || filterDept !== "all") && (
            <Button variant="ghost" size="sm" onClick={() => { setEmpSearch(""); setFilterStatus("all"); setFilterDept("all"); }} className="gap-1.5 h-9">
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-xs">
        {Object.entries(leaveTypeColors).map(([type, cls]) => (
          <div key={type} className={`flex items-center gap-1.5 px-2 py-1 rounded-md border ${cls}`}>
            <span className="w-2 h-2 rounded-full" />
            <span className="capitalize">{type}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-md border bg-destructive/10 text-destructive border-destructive/30">
          <span className="w-2 h-2 rounded-full bg-destructive" />
          <span>Holiday</span>
        </div>
      </div>

      {loading ? (
        <Card>
          <CardContent className="p-3 sm:p-4">
            <div className="grid grid-cols-7 gap-1">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
                <div key={d} className="text-center text-xs font-semibold text-muted-foreground py-2"><Skeleton className="h-4 w-8 mx-auto" /></div>
              ))}
              {Array.from({ length: 35 }).map((_, i) => (
                <Skeleton key={i} className="h-12 sm:h-16 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      ) : filteredLeaves.length === 0 ? (
        <Card>
          <CardContent className="p-8 flex flex-col items-center justify-center text-center">
            <Users className="h-10 w-10 text-muted-foreground/50 mb-2" />
            <p className="text-muted-foreground font-medium">No leave data found</p>
            <p className="text-muted-foreground/70 text-sm">Try adjusting your filters or check back later</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-3 sm:p-4">
            <div className="grid grid-cols-7 gap-1">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
                <div key={d} className="text-center text-xs font-semibold text-muted-foreground py-2">{d}</div>
              ))}

              {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                <div key={`empty-${i}`} className="h-12 sm:h-16" />
              ))}

              {days.map(day => {
                const dateKey = format(day, "yyyy-MM-dd");
                const dayLeaves = dayLeavesMap[dateKey] || [];
                const isHoliday = !!holidays[dateKey];
                const isToday = isSameDay(day, new Date());
                const isSelected = selectedDay === dateKey;
                const isHovered = hoveredDay === dateKey;
                const hasLeave = dayLeaves.length > 0;

                return (
                  <div
                    key={dateKey}
                    className={cn(
                      "relative h-12 sm:h-16 border border-border/30 rounded-lg p-1 cursor-pointer transition-all duration-150 hover:shadow-md",
                      isToday && "ring-2 ring-primary/50 bg-primary/5",
                      isSelected && "ring-2 ring-accent/70 bg-accent/10",
                      isHovered && !isSelected && "bg-muted/20",
                      !hasLeave && !isHoliday && "hover:bg-muted/10"
                    )}
                    onMouseEnter={() => setHoveredDay(dateKey)}
                    onMouseLeave={() => setHoveredDay(null)}
                    onClick={() => setSelectedDay(isSelected ? null : dateKey)}
                  >
                    {isHoliday && (
                      <div className="absolute top-1 right-1 h-4 w-4 rounded-full bg-destructive/20 text-destructive flex items-center justify-center text-[8px] font-bold">H</div>
                    )}

                    <div className={cn(
                      "text-xs sm:text-sm font-medium",
                      isHoliday && "text-destructive font-bold",
                      !isHoliday && "text-foreground",
                      isHoliday && "pr-5"
                    )}>
                      {format(day, "d")}
                    </div>

                    {hasLeave && (
                      <div className="mt-0.5 space-y-0.5">
                        {dayLeaves.slice(0, 3).map(req => (
                          <div
                            key={req.id}
                            className={cn(
                              "text-[9px] sm:text-[10px] px-1 py-0.5 rounded truncate border",
                              leaveTypeColors[req.type] || "bg-muted text-muted-foreground"
                            )}
                          >
                            {req.employee_name.split(" ")[0]}
                          </div>
                        ))}
                        {dayLeaves.length > 3 && (
                          <div className="text-[9px] text-muted-foreground text-center">+{dayLeaves.length - 3} more</div>
                        )}
                      </div>
                    )}

                    {hoveredDay === dateKey && (hasLeave || isHoliday) && (
                      <div className="absolute z-20 left-0 top-full mt-1 bg-popover border border-border rounded-lg shadow-xl p-2 w-48 text-xs animate-enter">
                        <p className="font-semibold mb-1">{format(day, "MMM d, yyyy")}</p>
                        {isHoliday && (
                          <div className="py-1 border-b">
                            <p className="font-medium text-destructive">{holidays[dateKey]}</p>
                            <p className="text-muted-foreground capitalize">Public Holiday</p>
                          </div>
                        )}
                        {hasLeave && dayLeaves.map(req => (
                          <div key={req.id} className="py-1 border-b last:border-0">
                            <p className="font-medium">{req.employee_name}</p>
                            <p className="text-muted-foreground capitalize">{req.type} — {req.status}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {selectedDay && (
        <Card className="animate-enter">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-primary" />
              {format(new Date(selectedDay), "MMMM d, yyyy")}
              <Badge variant="outline">{selectedDayLeaves.length} request(s)</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedDayLeaves.length === 0 ? (
              <p className="text-sm text-muted-foreground">No leave requests on this date</p>
            ) : (
              <div className="space-y-2">
                {selectedDayLeaves.map(req => (
                  <div key={req.id} className="flex items-center justify-between py-2 border-b last:border-0 hover:bg-muted/30 rounded-lg px-2 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                        {req.employee_name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{req.employee_name}</p>
                        <p className="text-xs text-muted-foreground capitalize">{req.type} — {req.department}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className={statusColors[req.status] || ""}>
                      {req.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Public Holidays
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {Object.entries(holidays).map(([date, name]) => (
              <div key={date} className="flex items-center gap-2 text-xs">
                <div className="h-2 w-2 rounded-full bg-destructive" />
                <span className="font-medium">{format(new Date(date), "MMM d")}</span>
                <span className="text-muted-foreground">{name}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

const TeamCalendar = () => (
  <ProtectedRoute allowedRoles={["super_admin", "admin", "manager"]}>
    <PageBackground variant="leave">
      <TeamCalendarContent />
    </PageBackground>
  </ProtectedRoute>
);

export default TeamCalendar;