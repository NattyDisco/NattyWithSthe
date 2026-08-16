import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/employee/PageHeader";
import { StatCard, SectionCard } from "@/components/employee/StatCard";
import { useEmployeeSession } from "@/hooks/useEmployeeSession";
import {
  fetchMyLeaves,
  computeLeaveBalance,
  leaveLabel,
  LEAVE_TYPES,
  type LeaveRow,
} from "@/lib/employeeApi";
import { submitLeaveRequest, checkLeaveOverlap, uploadLeaveDocument } from "@/lib/leave/leaveApi";
import {
  CalendarOff,
  Plus,
  CheckCircle2,
  Clock,
  XCircle,
  Download,
  FileText,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { PageBackground } from "@/components/PageBackground";

const statusStyle: Record<string, string> = {
  pending: "bg-warning/15 text-warning border-warning/30",
  approved: "bg-success/15 text-success border-success/30",
  rejected: "bg-destructive/15 text-destructive border-destructive/30",
};

const statusIcon: Record<string, any> = {
  pending: Clock,
  approved: CheckCircle2,
  rejected: XCircle,
};

export default function EmployeeLeave() {
  const { session } = useEmployeeSession();
  const navigate = useNavigate();
  const empId = session?.id;

  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ type: "", start_date: "", end_date: "", reason: "" });
  const [letter, setLetter] = useState<LeaveRow | null>(null);

  const load = async () => {
    if (!empId || !session?.company_id) return;
    setLoading(true);
    try {
      const data = await fetchMyLeaves(empId, session.company_id);
      setLeaves(data);
    } catch (e) {
      console.error(e);
      toast.error("Failed to load leave requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!empId) return;
    load();
  }, [empId, session?.company_id]);

  const balance = useMemo(() => computeLeaveBalance(leaves), [leaves]);

  const submit = async () => {
    if (!form.type || !form.start_date || !form.end_date) {
      toast.warning("Please fill all required fields");
      return;
    }
    if (new Date(form.end_date) < new Date(form.start_date)) {
      toast.warning("End date cannot be before start date");
      return;
    }
    setSubmitting(true);
    try {
      const overlap = await checkLeaveOverlap(empId!, session!.company_id!, form.start_date, form.end_date);
      if (overlap) {
        toast.error("Leave request conflict", {
          description: "You already have a leave request covering part or all of these dates.",
        });
        setSubmitting(false);
        return;
      }

      const created = await submitLeaveRequest({
        company_id: session!.company_id!,
        employee_id: empId!,
        employee_name: session!.name,
        type: form.type,
        start_date: form.start_date,
        end_date: form.end_date,
        reason: form.reason,
        status: "pending",
      });

      toast.success("Leave request submitted successfully", {
        description: "Your request has been sent to the administrator for review.",
      });
      setForm({ type: "", start_date: "", end_date: "", reason: "" });
      setOpen(false);
      load();
    } catch (e: any) {
      toast.error(e?.message || "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  };

  const downloadLetter = (lr: LeaveRow) => {
    const w = window.open("", "_blank", "width=800,height=600");
    if (!w) return;
    const days = Math.max(1, Math.round((new Date(lr.end_date).getTime() - new Date(lr.start_date).getTime()) / 86400000) + 1);
    w.document.write(`<html><head><title>Leave Approval</title></head><body style="font-family:Arial;padding:32px;color:#111">
      <h2 style="text-align:center;border-bottom:2px solid #16a34a;padding-bottom:8px">LEAVE ${lr.status.toUpperCase()} LETTER</h2>
      <p style="margin-top:24px">Dear <b>${lr.employee_name}</b>,</p>
      <p>Your request for <b>${leaveLabel(lr.type)}</b> from <b>${lr.start_date}</b> to <b>${lr.end_date}</b> (${days} day(s)) has been <b>${lr.status}</b>.</p>
      ${lr.reason ? `<p><b>Reason:</b> ${lr.reason}</p>` : ""}
      <p style="margin-top:24px">Regards,<br/><b>Human Resources Department</b></p>
      <p style="margin-top:32px;font-size:11px;color:#666">Generated on ${new Date().toLocaleString()}</p>
      <script>window.onload=()=>window.print()</script></body></html>`);
    w.document.close();
  };

  if (!session) return null;

  return (
    <PageBackground variant="employee-leave">
      <div className="space-y-6">
        <PageHeader
          title="My Leave"
          subtitle="Apply for leave and track your requests. Approvals are handled by your administrator."
          icon={CalendarOff}
          actions={
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate("/employee/dashboard")} className="gap-1.5">
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button onClick={() => setOpen(true)} className="gap-1.5"><Plus className="h-4 w-4" /> Apply for Leave</Button>
            </div>
          }
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Annual Entitled" value={21} icon={CalendarOff} color="#6366f1" />
          <StatCard label="Annual Used" value={balance.annualUsed} icon={CheckCircle2} color="#22c55e" />
          <StatCard label="Annual Remaining" value={balance.annualRemaining} icon={CalendarOff} color="#3b82f6" />
          <StatCard label="Sick Entitled" value={10} icon={CalendarOff} color="#f97316" />
          <StatCard label="Sick Used" value={balance.sickUsed} icon={CheckCircle2} color="#ef4444" />
          <StatCard label="Sick Remaining" value={balance.sickRemaining} icon={CalendarOff} color="#3b82f6" />
          <StatCard label="Total Pending" value={balance.pending} icon={Clock} color="#eab308" />
        </div>

        <SectionCard title="Leave History & Status" icon={FileText}>
          {loading ? (
            <p className="text-sm text-muted-foreground py-4">Loading...</p>
          ) : leaves.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">No leave requests yet.</p>
          ) : (
            <div className="space-y-3">
              {leaves.map((lr) => {
                const Icon = statusIcon[lr.status] || Clock;
                const days = Math.max(1, Math.round((new Date(lr.end_date).getTime() - new Date(lr.start_date).getTime()) / 86400000) + 1);
                return (
                  <div key={lr.id} className="rounded-xl border border-border/60 p-4 hover:shadow-md transition-all">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-semibold">{leaveLabel(lr.type)}</p>
                          <p className="text-sm text-muted-foreground">{lr.start_date} → {lr.end_date} · {days} day(s)</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={statusStyle[lr.status] || ""}>{lr.status}</Badge>
                        {lr.status === "approved" && (
                          <Button variant="outline" size="sm" onClick={() => downloadLetter(lr)} className="gap-1.5">
                            <Download className="h-4 w-4" /> Letter
                          </Button>
                        )}
                      </div>
                    </div>
                    {lr.reason && <p className="text-sm text-muted-foreground mt-2">{lr.reason}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle>Apply for Leave</DialogTitle><DialogDescription>Fill in your leave request details below.</DialogDescription></DialogHeader>
            <div className="flex-1 overflow-y-auto min-h-0">
              <div className="space-y-4 py-2">
              <div className="space-y-1">
                <Label>Leave Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))} modal={false}>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>{LEAVE_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1"><Label>Start Date</Label><Input type="date" value={form.start_date} onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))} /></div>
                <div className="space-y-1"><Label>End Date</Label><Input type="date" value={form.end_date} onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))} /></div>
              </div>
              <div className="space-y-1">
                <Label>Reason (optional)</Label>
                <Textarea value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} placeholder="Add a note for your manager..." />
              </div>
              <p className="text-[11px] text-muted-foreground text-center">You cannot approve or modify leave. An administrator will review your request.</p>
            </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)} className="h-10">Cancel</Button>
              <Button onClick={submit} disabled={submitting} className="h-10">
                {submitting ? "Submitting..." : "Submit Request"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!letter} onOpenChange={(o) => !o && setLetter(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Approval Letter</DialogTitle><DialogDescription>Generated approval letter for the selected leave request.</DialogDescription></DialogHeader>
            {letter && (
              <div className="text-sm space-y-2">
                <p>Dear <b>{letter.employee_name}</b>,</p>
                <p>Your <b>{leaveLabel(letter.type)}</b> from <b>{letter.start_date}</b> to <b>{letter.end_date}</b> is <b>{letter.status}</b>.</p>
                <Button variant="outline" size="sm" onClick={() => downloadLetter(letter)} className="gap-1.5"><Download className="h-4 w-4" /> Download / Print</Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </PageBackground>
  );
}
