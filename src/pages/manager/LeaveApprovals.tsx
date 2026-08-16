import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useEmployees } from "@/context/EmployeeContext";
import { ApprovalCard } from "@/components/leave/ApprovalCard";
import { LeaveTimeline } from "@/components/leave/LeaveTimeline";
import { PageBackground } from "@/components/PageBackground";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { CalendarOff, Clock, Check, X, Filter, Calendar as CalendarIcon, Users, TrendingUp, AlertTriangle, Search, RotateCcw, UserCheck, Bell } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay } from "date-fns";
import { toast } from "sonner";
import { notifyLeaveEvent } from "@/lib/notifications/leaveNotifications";

const leaveTypes = [
  { value: "all", label: "All Types" },
  { value: "annual", label: "Annual Leave" },
  { value: "sick", label: "Sick Leave" },
  { value: "compassionate", label: "Compassionate Leave" },
  { value: "maternity", label: "Maternity Leave" },
  { value: "paternity", label: "Paternity Leave" },
  { value: "unpaid", label: "Unpaid Leave" },
  { value: "study", label: "Study Leave" },
  { value: "other", label: "Other" },
];

const statusOptions = [
  { value: "all", label: "All Status" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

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
  working_days: number;
  balance: number;
  user_id: string;
  company_id: string;
  created_at: string;
  comment: string | null;
}

function calculateWorkingDays(start: string, end: string): number {
  const s = new Date(start);
  const e = new Date(end);
  let count = 0;
  const current = new Date(s);
  while (current <= e) {
    const day = current.getDay();
    if (day !== 0 && day !== 6) count++;
    current.setDate(current.getDate() + 1);
  }
  return count;
}

function LeaveApprovalsContent() {
  const { employees, companyId } = useEmployees();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterDept, setFilterDept] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("pending");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionComment, setActionComment] = useState<Record<string, string>>({});

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const query = supabase
        .from("leave_requests")
        .select("*")
        .eq("company_id", companyId || "")
        .order("created_at", { ascending: false });

      const { data, error } = await query;
      if (error) throw error;

      const mapped: LeaveRequest[] = (data || []).map((r: any) => ({
        ...r,
        working_days: r.working_days || calculateWorkingDays(r.start_date, r.end_date),
        balance: r.balance ?? 20,
      }));

      setRequests(mapped);
    } catch (err) {
      console.error("Error fetching leaves:", err);
      toast.error("Failed to load leave requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLeaves(); }, [refreshKey, companyId]);

  const filteredRequests = useMemo(() => {
    return requests.filter(r => {
      if (filterDept !== "all" && r.department !== filterDept) return false;
      if (filterType !== "all" && r.type !== filterType) return false;
      if (filterStatus !== "all" && r.status !== filterStatus) return false;
      if (filterDateFrom && r.start_date < filterDateFrom) return false;
      if (filterDateTo && r.end_date > filterDateTo) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          r.employee_name.toLowerCase().includes(q) ||
          r.type.toLowerCase().includes(q) ||
          (r.reason && r.reason.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [requests, filterDept, filterType, filterStatus, filterDateFrom, filterDateTo, searchQuery]);

  const pendingCount = requests.filter(r => r.status === "pending").length;
  const approvedCount = requests.filter(r => r.status === "approved").length;
  const rejectedCount = requests.filter(r => r.status === "rejected").length;

  const departments = useMemo(() => {
    const depts = new Set(requests.map(r => r.department).filter(Boolean));
    return Array.from(depts).sort();
  }, [requests]);

  const selectedRequest = requests.find(r => r.id === selectedRequestId) || null;

  const upcomingAbsences = useMemo(() => {
    const now = new Date();
    const monthEnd = endOfMonth(now);
    return requests.filter(r => {
      if (r.status !== "approved" && r.status !== "pending") return false;
      const end = new Date(r.end_date);
      return end >= now && end <= monthEnd;
    }).sort((a, b) => a.start_date.localeCompare(b.start_date));
  }, [requests]);

  const handleApprove = async (req: LeaveRequest) => {
    const comment = actionComment[req.id] || "";
    await updateStatus(req.id, "approved", comment);
    setActionComment(prev => ({ ...prev, [req.id]: "" }));
  };

  const handleReject = async (req: LeaveRequest) => {
    const comment = actionComment[req.id] || "";
    if (!comment.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }
    await updateStatus(req.id, "rejected", comment);
    setActionComment(prev => ({ ...prev, [req.id]: "" }));
  };

  const updateStatus = async (id: string, status: 'approved' | 'rejected', comment?: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from('leave_requests').update({ 
      status, 
      comment: comment || null,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    }).eq('company_id', companyId || '').eq('id', id);
    
    if (error) { 
      toast.error("Failed to update status"); 
      return; 
    }

    const req = requests.find(r => r.id === id);
    if (req) {
      await notifyLeaveEvent({
        companyId: companyId || '',
        type: status === "approved" ? "leave_approved" : "leave_rejected",
        employeeId: req.employee_id,
        employeeName: req.employee_name,
        leaveType: req.type,
        startDate: req.start_date,
        endDate: req.end_date,
        comment,
        metadata: { request_id: id },
      });
    }

    toast.success(`Leave request ${status}`, {
      description: comment ? `Comment: ${comment}` : undefined,
    });
    setRefreshKey(k => k + 1);
  };

  const handleRefresh = () => {
    setRefreshKey(k => k + 1);
    toast.success("Refreshed");
  };

  const resetFilters = () => {
    setSearchQuery("");
    setFilterDept("all");
    setFilterType("all");
    setFilterStatus("pending");
    setFilterDateFrom("");
    setFilterDateTo("");
  };

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-success to-info bg-clip-text text-transparent">Leave Approvals</h1>
          <p className="text-muted-foreground">Review and approve pending leave requests</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} className="gap-1.5">
            <TrendingUp className="h-4 w-4" /> Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
            <CalendarIcon className="h-4 w-4" /> Back
          </Button>
        </div>
      </div>

      {}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-warning/20 bg-gradient-to-br from-warning/5 to-transparent">
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-warning/15 flex items-center justify-center">
              <Clock className="h-5 w-5 text-warning" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Pending</p>
              <p className="text-xl font-bold text-warning">{pendingCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-success/20 bg-gradient-to-br from-success/5 to-transparent">
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-success/15 flex items-center justify-center">
              <Check className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Approved</p>
              <p className="text-xl font-bold text-success">{approvedCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-destructive/20 bg-gradient-to-br from-destructive/5 to-transparent">
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-destructive/15 flex items-center justify-center">
              <X className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Rejected</p>
              <p className="text-xl font-bold text-destructive">{rejectedCount}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {}
      <Card className="border-border/60">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row lg:items-end gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by employee, type, or reason..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select value={filterDept} onValueChange={setFilterDept}>
                <SelectTrigger className="w-[150px]"><SelectValue placeholder="Department" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {departments.map(d => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-[150px]"><SelectValue placeholder="Leave Type" /></SelectTrigger>
                <SelectContent>
                  {leaveTypes.map(lt => (
                    <SelectItem key={lt.value} value={lt.value}>{lt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {statusOptions.map(s => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1">
                <RotateCcw className="h-4 w-4" /> Reset
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="list" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="list">Approval List</TabsTrigger>
          <TabsTrigger value="timeline">Timeline View</TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="animate-enter">
          {loading ? (
            <Card><CardContent className="space-y-4 p-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </CardContent></Card>
          ) : filteredRequests.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-muted-foreground">
              <UserCheck className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No leave requests match your filters</p>
            </CardContent></Card>
          ) : (
            <div className="space-y-3">
              {filteredRequests.map(req => (
                <Card key={req.id} className="border-border/60 hover:shadow-md transition-all">
                  <CardContent className="p-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center text-sm font-bold text-primary">
                          {req.employee_name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{req.employee_name}</p>
                          <p className="text-xs text-muted-foreground">{req.department} · {req.type}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-sm">
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <CalendarIcon className="h-3.5 w-3.5" />
                          <span>{req.start_date} → {req.end_date}</span>
                        </div>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{req.working_days} days</span>
                        </div>
                        <Badge variant="outline" className={
                          req.status === "pending" ? "bg-warning/15 text-warning border-warning/30" :
                          req.status === "approved" ? "bg-success/15 text-success border-success/30" :
                          "bg-destructive/15 text-destructive border-destructive/30"
                        }>
                          {req.status}
                        </Badge>
                      </div>
                    </div>
                    {req.reason && (
                      <p className="text-sm text-muted-foreground mt-2 line-clamp-1">{req.reason}</p>
                    )}
                    {req.status === "pending" && (
                      <div className="mt-3 pt-3 border-t border-border/60 space-y-2">
                        <Textarea
                          placeholder="Add a comment (required for rejection)..."
                          value={actionComment[req.id] || ""}
                          onChange={e => setActionComment(prev => ({ ...prev, [req.id]: e.target.value }))}
                          className="min-h-[60px] text-sm"
                        />
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            onClick={() => handleApprove(req)}
                            className="gap-1.5 bg-success hover:bg-success/90 text-white"
                          >
                            <Check className="h-4 w-4" /> Approve
                          </Button>
                          <Button 
                            size="sm" 
                            variant="destructive"
                            onClick={() => handleReject(req)}
                            className="gap-1.5"
                          >
                            <X className="h-4 w-4" /> Reject
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => setSelectedRequestId(req.id)}
                            className="gap-1.5"
                          >
                            <Clock className="h-4 w-4" /> Timeline
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="timeline" className="animate-enter">
          {loading ? (
            <Card><CardContent className="py-8 flex justify-center"><Skeleton className="h-8 w-8 animate-spin" /></CardContent></Card>
          ) : selectedRequest ? (
            <div className="space-y-4">
              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center text-sm font-bold text-primary">
                      {selectedRequest.employee_name.charAt(0).toUpperCase()}
                    </div>
                    {selectedRequest.employee_name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                    <div><p className="text-xs text-muted-foreground">Type</p><p className="font-medium capitalize">{selectedRequest.type}</p></div>
                    <div><p className="text-xs text-muted-foreground">From</p><p className="font-medium">{selectedRequest.start_date}</p></div>
                    <div><p className="text-xs text-muted-foreground">To</p><p className="font-medium">{selectedRequest.end_date}</p></div>
                    <div><p className="text-xs text-muted-foreground">Days</p><p className="font-medium">{selectedRequest.working_days}</p></div>
                  </div>
                  {selectedRequest.reason && (
                    <div className="mt-3 text-sm"><span className="text-muted-foreground">Reason:</span> <span className="font-medium">{selectedRequest.reason}</span></div>
                  )}
                  {selectedRequest.status === "pending" && (
                    <div className="mt-3 pt-3 border-t border-border/60 space-y-2">
                      <Textarea
                        placeholder="Add a comment..."
                        value={actionComment[selectedRequest.id] || ""}
                        onChange={e => setActionComment(prev => ({ ...prev, [selectedRequest.id]: e.target.value }))}
                        className="min-h-[60px] text-sm"
                      />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleApprove(selectedRequest)} className="gap-1.5 bg-success hover:bg-success/90 text-white">
                          <Check className="h-4 w-4" /> Approve
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleReject(selectedRequest)} className="gap-1.5">
                          <X className="h-4 w-4" /> Reject
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
              <LeaveTimeline requestId={selectedRequest.id} />
            </div>
          ) : (
            <Card><CardContent className="py-12 text-center text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>Select a request from the list to view its timeline</p>
            </CardContent></Card>
          )}
        </TabsContent>
      </Tabs>

      {upcomingAbsences.length > 0 && (
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Team Calendar — Upcoming Absences
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {upcomingAbsences.slice(0, 10).map(req => (
                <div key={req.id} className="flex items-center justify-between py-2 border-b last:border-0 hover:bg-muted/30 rounded-lg px-2 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center text-xs font-bold text-primary">
                      {req.employee_name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{req.employee_name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{req.type} — {req.start_date} to {req.end_date}</p>
                    </div>
                  </div>
                  <Badge variant="outline" className={req.status === "approved" ? "bg-success/15 text-success border-success/30" : "bg-warning/15 text-warning border-warning/30"}>
                    {req.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

const LeaveApprovals = () => (
  <ProtectedRoute allowedRoles={["super_admin", "admin", "manager"]}>
    <PageBackground variant="leave">
      <LeaveApprovalsContent />
    </PageBackground>
  </ProtectedRoute>
);

export default LeaveApprovals;