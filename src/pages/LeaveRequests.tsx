import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEmployees } from "@/context/EmployeeContext";
import { supabase } from "@/integrations/supabase/client";
import { Check, X, Plus, CalendarOff, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { PageBackground } from "@/components/PageBackground";

const leaveTypes = [
  { value: "annual", label: "Annual Leave" },
  { value: "sick", label: "Sick Leave" },
  { value: "compassionate", label: "Compassionate Leave" },
  { value: "maternity", label: "Maternity Leave" },
  { value: "paternity", label: "Paternity Leave" },
  { value: "unpaid", label: "Unpaid Leave" },
  { value: "study", label: "Study Leave" },
  { value: "other", label: "Other" },
];

const statusStyles: Record<string, string> = {
  pending: "bg-warning/15 text-warning border-warning/30",
  approved: "bg-success/15 text-success border-success/30",
  rejected: "bg-destructive/15 text-destructive border-destructive/30",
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
  created_at: string;
}

const LeaveRequests = () => {
  const { employees, companyId } = useEmployees();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<LeaveRecord[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    employee_id: '',
    type: '',
    start_date: '',
    end_date: '',
    reason: '',
  });

  const fetchLeaves = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from('leave_requests')
      .select('*')
      .eq('company_id', companyId || '')
      .order('created_at', { ascending: false });
    if (data) setRequests(data);
  };

  useEffect(() => { fetchLeaves(); }, []);

  const submitLeave = async () => {
    if (!form.employee_id || !form.type || !form.start_date || !form.end_date) {
      toast.warning("Please fill all required fields");
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const emp = employees.find(e => e.id === form.employee_id);
    setLoading(true);
    const { error } = await supabase.from('leave_requests').insert({
      company_id: companyId,
      employee_id: form.employee_id,
      employee_name: emp?.name || 'Unknown',
      type: form.type,
      start_date: form.start_date,
      end_date: form.end_date,
      reason: form.reason || null,
      user_id: user.id,
    });
    setLoading(false);

    if (error) { toast.error("Failed to submit leave request"); return; }
    toast.success("Leave request submitted");
    setForm({ employee_id: '', type: '', start_date: '', end_date: '', reason: '' });
    setOpen(false);
    fetchLeaves();
  };

  const updateStatus = async (id: string, status: 'approved' | 'rejected') => {
    const { error } = await supabase.from('leave_requests').update({ status }).eq('company_id', companyId || '').eq('id', id);
    if (error) { toast.error("Failed to update"); return; }
    toast.success(`Leave ${status}`);
    fetchLeaves();
  };

  const getLeaveTypeLabel = (value: string) => leaveTypes.find(t => t.value === value)?.label || value;

  const pendingCount = requests.filter(r => r.status === 'pending').length;
  const approvedCount = requests.filter(r => r.status === 'approved').length;

  return (
    <PageBackground variant="leave">
      <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Leave Management</h1>
          <p className="text-muted-foreground">Manage employee leave requests with multiple leave types.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />New Request</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Submit Leave Request</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-1">
                <Label>Employee</Label>
                <Select value={form.employee_id} onValueChange={v => setForm(p => ({ ...p, employee_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                  <SelectContent>
                    {employees.map(emp => (
                      <SelectItem key={emp.id} value={emp.id}>{emp.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Leave Type</Label>
                <Select value={form.type} onValueChange={v => setForm(p => ({ ...p, type: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select leave type" /></SelectTrigger>
                  <SelectContent>
                    {leaveTypes.map(lt => (
                      <SelectItem key={lt.value} value={lt.value}>{lt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Start Date</Label>
                  <Input type="date" value={form.start_date} onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label>End Date</Label>
                  <Input type="date" value={form.end_date} onChange={e => setForm(p => ({ ...p, end_date: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Reason</Label>
                <Textarea value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} placeholder="Optional reason..." />
              </div>
            </div>
            <Button onClick={submitLeave} disabled={loading} className="w-full">
              {loading ? "Submitting..." : "Submit Request"}
            </Button>
          </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <CalendarOff className="h-8 w-8 text-warning" />
            <div>
              <p className="text-sm text-muted-foreground">Pending</p>
              <p className="text-2xl font-bold">{pendingCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <Check className="h-8 w-8 text-success" />
            <div>
              <p className="text-sm text-muted-foreground">Approved</p>
              <p className="text-2xl font-bold">{approvedCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <X className="h-8 w-8 text-destructive" />
            <div>
              <p className="text-sm text-muted-foreground">Total Requests</p>
              <p className="text-2xl font-bold">{requests.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Leave Type</TableHead>
                <TableHead>From</TableHead>
                <TableHead>To</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No leave requests yet</TableCell></TableRow>
              )}
              {requests.map(req => (
                <TableRow key={req.id}>
                  <TableCell className="font-medium">{req.employee_name}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{getLeaveTypeLabel(req.type)}</Badge>
                  </TableCell>
                  <TableCell>{req.start_date}</TableCell>
                  <TableCell>{req.end_date}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{req.reason || '—'}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={statusStyles[req.status] || ''}>
                      {req.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-1">
                    {req.status === 'pending' && (
                      <>
                        <Button size="sm" variant="outline" className="text-success" onClick={() => updateStatus(req.id, 'approved')}>
                          <Check className="h-4 w-4 mr-1" />Approve
                        </Button>
                        <Button size="sm" variant="outline" className="text-destructive" onClick={() => updateStatus(req.id, 'rejected')}>
                          <X className="h-4 w-4 mr-1" />Reject
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      </div>
    </PageBackground>
  );
};

export default LeaveRequests;
