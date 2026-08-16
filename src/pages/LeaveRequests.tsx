import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEmployees } from "@/context/EmployeeContext";
import { EmployeeSearchSelect } from "@/components/EmployeeSearchSelect";
import { supabase } from "@/integrations/supabase/client";
import { Check, X, Plus, CalendarOff, ArrowLeft, Search, Filter, RotateCcw, UserCheck, Clock, Download } from "lucide-react";
import { toast } from "sonner";
import { PageBackground } from "@/components/PageBackground";
import { notifyLeaveEvent } from "@/lib/notifications/leaveNotifications";

const leaveTypes = [
  { value: "annual", label: "Annual Leave", color: "#6366f1" },
  { value: "sick", label: "Sick Leave", color: "#f97316" },
  { value: "compassionate", label: "Compassionate Leave", color: "#ef4444" },
  { value: "maternity", label: "Maternity Leave", color: "#ec4899" },
  { value: "paternity", label: "Paternity Leave", color: "#3b82f6" },
  { value: "unpaid", label: "Unpaid Leave", color: "#64748b" },
  { value: "study", label: "Study Leave", color: "#8b5cf6" },
  { value: "other", label: "Other", color: "#6b7280" },
];

const statusStyles: Record<string, { bg: string; text: string; border: string; icon: any }> = {
  pending: { bg: "bg-warning/15", text: "text-warning", border: "border-warning/30", icon: Clock },
  approved: { bg: "bg-success/15", text: "text-success", border: "border-success/30", icon: Check },
  rejected: { bg: "bg-destructive/15", text: "text-destructive", border: "border-destructive/30", icon: X },
  cancelled: { bg: "bg-muted/15", text: "text-muted-foreground", border: "border-muted/30", icon: X },
};

interface LeaveRecord {
  id: string;
  employee_id: string;
  employee_name: string;
  type: string;
  start_date: string;
  end_date: string;
  reason: string | null;
  status: string;
  user_id: string;
  company_id: string;
  created_at: string;
  department?: string;
  working_days?: number;
}

const LeaveRequests = () => {
  const { employees, companyId } = useEmployees();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<LeaveRecord[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [form, setForm] = useState({
    employee_id: '',
    type: '',
    start_date: '',
    end_date: '',
    reason: '',
  });

  const filteredRequests = requests.filter(req => {
    if (statusFilter !== "all" && req.status !== statusFilter) return false;
    if (typeFilter !== "all" && req.type !== typeFilter) return false;
    if (dateFrom && req.start_date < dateFrom) return false;
    if (dateTo && req.end_date > dateTo) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        req.employee_name.toLowerCase().includes(q) ||
        req.type.toLowerCase().includes(q) ||
        (req.reason && req.reason.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const fetchLeaves = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase
      .from('leave_requests')
      .select('*')
      .eq('company_id', companyId || '')
      .order('created_at', { ascending: false });
    if (error) {
      toast.error("Failed to load leave requests");
      console.error(error);
    } else if (data) {
      setRequests(data as LeaveRecord[]);
    }
  };

  useEffect(() => { fetchLeaves(); }, [companyId]);

  const submitLeave = async () => {
    if (!form.employee_id || !form.type || !form.start_date || !form.end_date) {
      toast.warning("Please fill all required fields");
      return;
    }
    if (form.start_date > form.end_date) {
      toast.error("End date must be after start date");
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const emp = employees.find(e => e.id === form.employee_id);
    setSaving(true);
    const { data, error } = await supabase.from('leave_requests').insert({
      company_id: companyId,
      employee_id: form.employee_id,
      employee_name: emp?.name || 'Unknown',
      department: emp?.department || '',
      type: form.type,
      start_date: form.start_date,
      end_date: form.end_date,
      reason: form.reason || null,
      user_id: user.id,
      status: 'pending',
    }).select().single();

    if (error) { 
      toast.error("Failed to submit leave request"); 
      setSaving(false);
      return; 
    }

    const created = data as LeaveRecord;
    
    // Send notifications
    const empSession = employees.find(e => e.id === form.employee_id);
    if (empSession) {
      await notifyLeaveEvent({
        companyId: companyId || '',
        type: "leave_submitted",
        employeeId: form.employee_id,
        employeeName: emp?.name || "Employee",
        leaveType: form.type,
        startDate: form.start_date,
        endDate: form.end_date,
        metadata: { request_id: created.id },
      });
    }

    toast.success("Leave request submitted successfully", {
      description: `${form.type} from ${form.start_date} to ${form.end_date}`,
    });
    setForm({ employee_id: '', type: '', start_date: '', end_date: '', reason: '' });
    setOpen(false);
    fetchLeaves();
    setSaving(false);
  };

  const updateStatus = async (id: string, status: 'approved' | 'rejected', comment?: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast.error("You must be signed in to approve/reject leave requests");
      return;
    }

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
    fetchLeaves();
  };

  const getLeaveTypeLabel = (value: string) => leaveTypes.find(t => t.value === value)?.label || value;
  const getLeaveTypeColor = (value: string) => leaveTypes.find(t => t.value === value)?.color || "#6366f1";

  const pendingCount = requests.filter(r => r.status === 'pending').length;
  const approvedCount = requests.filter(r => r.status === 'approved').length;
  const rejectedCount = requests.filter(r => r.status === 'rejected').length;
  const totalDays = requests.filter(r => r.status === 'approved').reduce((sum, r) => {
    const days = Math.max(1, Math.round((new Date(r.end_date).getTime() - new Date(r.start_date).getTime()) / 86400000) + 1);
    return sum + days;
  }, 0);

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setTypeFilter("all");
    setDateFrom("");
    setDateTo("");
  };

  return (
    <PageBackground variant="leave">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Leave Management</h1>
            <p className="text-muted-foreground mt-1">Manage employee leave requests with multiple leave types.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Button onClick={() => setOpen(true)} className="gap-1.5 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90">
              <Plus className="h-4 w-4" /> New Request
            </Button>
          </div>
        </div>

        {}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
            <CardContent className="pt-4 pb-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/15 flex items-center justify-center">
                <CalendarOff className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Days Approved</p>
                <p className="text-xl font-bold text-primary">{totalDays}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {}
        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row lg:items-end gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap flex-1">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    className="pl-8 w-[160px] sm:w-[200px]"
                    placeholder="Search requests..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[130px] sm:w-[150px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-[150px] sm:w-[180px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {leaveTypes.map(lt => (
                      <SelectItem key={lt.value} value={lt.value}>{lt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="date"
                  className="w-[140px] sm:w-[160px]"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  placeholder="From"
                />
                <Input
                  type="date"
                  className="w-[140px] sm:w-[160px]"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  placeholder="To"
                />
                <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1">
                  <RotateCcw className="h-4 w-4" /> Reset
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {}
        <Card className="border-border/60">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="whitespace-nowrap">Employee</TableHead>
                    <TableHead className="whitespace-nowrap">Leave Type</TableHead>
                    <TableHead className="whitespace-nowrap">From</TableHead>
                    <TableHead className="whitespace-nowrap">To</TableHead>
                    <TableHead className="whitespace-nowrap">Days</TableHead>
                    <TableHead className="whitespace-nowrap">Reason</TableHead>
                    <TableHead className="whitespace-nowrap">Status</TableHead>
                    <TableHead className="text-right whitespace-nowrap">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRequests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                        <CalendarOff className="h-12 w-12 mx-auto mb-3 opacity-30" />
                        <p>No leave requests found matching your filters.</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredRequests.map(req => {
                      const days = Math.max(1, Math.round((new Date(req.end_date).getTime() - new Date(req.start_date).getTime()) / 86400000) + 1);
                      const statusConfig = statusStyles[req.status] || statusStyles.pending;
                      const StatusIcon = statusConfig.icon;
                      const typeColor = getLeaveTypeColor(req.type);
                      return (
                        <TableRow key={req.id} className="hover:bg-muted/20 transition-colors">
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center text-xs font-bold text-primary">
                                {req.employee_name.charAt(0).toUpperCase()}
                              </div>
                              <span className="font-medium">{req.employee_name}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" style={{ backgroundColor: `${typeColor}15`, color: typeColor, borderColor: `${typeColor}30` }}>
                              {getLeaveTypeLabel(req.type)}
                            </Badge>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">{req.start_date}</TableCell>
                          <TableCell className="whitespace-nowrap">{req.end_date}</TableCell>
                          <TableCell className="whitespace-nowrap font-medium">{days}</TableCell>
                          <TableCell className="max-w-[200px] truncate text-muted-foreground">{req.reason || '—'}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={`${statusConfig.bg} ${statusConfig.text} ${statusConfig.border} border`}>
                              <StatusIcon className="h-3 w-3 mr-1" />
                              {req.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {req.status === 'approved' && (
                                <Button size="sm" variant="ghost" onClick={() => {}} className="h-8 w-8 p-0 text-success hover:text-success hover:bg-success/10" title="Download letter">
                                  <Download className="h-4 w-4" />
                                </Button>
                              )}
                              {req.status === 'pending' && (
                                <>
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    onClick={() => {
                                      const comment = prompt("Approval comment (optional):");
                                      if (comment !== null) updateStatus(req.id, 'approved', comment);
                                    }}
                                    className="h-8 w-8 p-0 text-success hover:text-success hover:bg-success/10"
                                    title="Approve"
                                  >
                                    <Check className="h-4 w-4" />
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    onClick={() => {
                                      const comment = prompt("Rejection reason (required):");
                                      if (comment) updateStatus(req.id, 'rejected', comment);
                                    }}
                                    className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                                    title="Reject"
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                  <Plus className="h-4 w-4 text-white" />
                </div>
                Submit Leave Request
              </DialogTitle>
              <DialogDescription>Submit a new leave request for review and approval.</DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto min-h-0">
              <div className="grid gap-4 py-2">
    <div className="space-y-1.5 p-3 rounded-xl bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/10">
                  <Label className="text-sm font-medium text-primary">Employee</Label>
                  <EmployeeSearchSelect
                    value={form.employee_id}
                    onValueChange={v => setForm(p => ({ ...p, employee_id: v }))}
                    placeholder="Select employee"
                    label=""
                  />
                </div>
              <div className="space-y-1.5 p-3 rounded-xl bg-gradient-to-br from-info/5 to-info/10 border border-info/10">
                <Label className="text-sm font-medium text-info">Leave Type</Label>
                <Select value={form.type} onValueChange={v => setForm(p => ({ ...p, type: v }))}>
                  <SelectTrigger className="bg-background/80 border-info/20 focus:border-info"><SelectValue placeholder="Select leave type" /></SelectTrigger>
                  <SelectContent>
                    {leaveTypes.map(lt => (
                      <SelectItem key={lt.value} value={lt.value}>
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: lt.color }} />
                          {lt.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5 p-3 rounded-xl bg-gradient-to-br from-accent/5 to-accent/10 border border-accent/10">
                  <Label className="text-sm font-medium text-accent">Start Date</Label>
                  <Input type="date" value={form.start_date} onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))} className="bg-background/80 border-accent/20 focus:border-accent" />
                </div>
                <div className="space-y-1.5 p-3 rounded-xl bg-gradient-to-br from-warning/5 to-warning/10 border border-warning/10">
                  <Label className="text-sm font-medium text-warning">End Date</Label>
                  <Input type="date" value={form.end_date} onChange={e => setForm(p => ({ ...p, end_date: e.target.value }))} className="bg-background/80 border-warning/20 focus:border-warning" />
                </div>
              </div>
              <div className="space-y-1.5 p-3 rounded-xl bg-gradient-to-br from-muted/5 to-muted/10 border border-muted/10">
                <Label className="text-sm font-medium">Reason</Label>
                <Textarea value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} placeholder="Optional reason..." className="bg-background/80" />
              </div>
            </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)} className="h-10">Cancel</Button>
              <Button onClick={submitLeave} disabled={saving} className="h-10 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90">
                {saving ? "Submitting..." : "Submit Request"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </PageBackground>
  );
};

export default LeaveRequests;
