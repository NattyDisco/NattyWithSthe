import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/employee/PageHeader";
import { SectionCard } from "@/components/employee/StatCard";
import { useEmployeeSession } from "@/hooks/useEmployeeSession";
import {
  fetchMyLeaves,
  fetchLeaveSettings,
  leaveLabel,
  type LeaveRow,
  type LeaveSettingsRow,
  canCancelLeave,
  cancelLeaveRequest,
} from "@/lib/employeeApi";
import {
  CalendarOff,
  Plus,
  CheckCircle2,
  Clock,
  XCircle,
  ArrowLeft,
  Download,
  Search,
  Filter,
  RotateCcw,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { PageBackground } from "@/components/PageBackground";

const statusOptions = ["all", "pending", "approved", "rejected", "cancelled"];

const statusStyle: Record<string, string> = {
  pending: "bg-warning/15 text-warning border-warning/30",
  approved: "bg-success/15 text-success border-success/30",
  rejected: "bg-destructive/15 text-destructive border-destructive/30",
  cancelled: "bg-muted/15 text-muted-foreground border-muted/30",
};

const statusIcon: Record<string, any> = {
  pending: Clock,
  approved: CheckCircle2,
  rejected: XCircle,
  cancelled: XCircle,
};

export default function LeaveHistory() {
  const { session } = useEmployeeSession();
  const navigate = useNavigate();
  const empId = session?.id;

  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [settings, setSettings] = useState<LeaveSettingsRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const load = async () => {
    if (!empId || !session?.company_id) return;
    setLoading(true);
    try {
      const [data, s] = await Promise.all([
        fetchMyLeaves(empId, session.company_id),
        fetchLeaveSettings(session.company_id),
      ]);
      setLeaves(data);
      setSettings(s);
    } catch (e) {
      console.error(e);
      toast.error("Failed to load leave history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!empId) return;
    load();
  }, [empId, session?.company_id]);

  const uniqueTypes = useMemo(() => {
    const types = Array.from(new Set(leaves.map((l) => l.type)));
    return types;
  }, [leaves]);

  const filtered = useMemo(() => {
    return leaves.filter((lr) => {
      if (statusFilter !== "all" && lr.status !== statusFilter) return false;
      if (typeFilter !== "all" && lr.type !== typeFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          lr.type.toLowerCase().includes(q) ||
          lr.start_date.includes(q) ||
          lr.end_date.includes(q) ||
          (lr.reason && lr.reason.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [leaves, statusFilter, typeFilter, search]);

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

  const handleCancel = async () => {
    if (!cancellingId || !session) return;
    setCancellingId(cancellingId);
    try {
      await cancelLeaveRequest(cancellingId, session.company_id!);
      toast.success("Leave request cancelled");
      load();
    } catch (e: any) {
      toast.error(e?.message || "Failed to cancel");
    } finally {
      setCancellingId(null);
    }
  };

  if (!session) return null;

  return (
    <PageBackground variant="employee-leave">
      <div className="space-y-6">
        <PageHeader
          title="Leave History"
          subtitle="View and manage all your leave requests."
          icon={FileText}
          actions={
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate("/employee/leave")} className="gap-1.5">
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button onClick={() => navigate("/employee/leave/apply")} className="gap-1.5">
                <Plus className="h-4 w-4" /> New Request
              </Button>
            </div>
          }
        />

        {}
        <div className="rounded-2xl bg-card border border-border/60 p-4">
          <div className="flex flex-col lg:flex-row lg:items-end gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-8 w-[160px] sm:w-[200px]"
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[130px] sm:w-[150px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s === "all" ? "All Status" : s.charAt(0).toUpperCase() + s.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[130px] sm:w-[150px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {uniqueTypes.map((t) => (
                    <SelectItem key={t} value={t}>
                      {leaveLabel(t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setSearch(""); setStatusFilter("all"); setTypeFilter("all"); }}
                className="gap-1"
              >
                <RotateCcw className="h-4 w-4" /> Reset
              </Button>
            </div>
          </div>
        </div>

        {}
        <SectionCard title="Leave Requests" icon={FileText}>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-10 w-10 rounded-xl shrink-0" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12">
              <CalendarOff className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
              <p className="text-sm text-muted-foreground">No leave requests found.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/employee/leave/apply")}
                className="mt-3 gap-1.5"
              >
                <Plus className="h-4 w-4" /> Apply for Leave
              </Button>
            </div>
          ) : (
            <div className="rounded-2xl border border-border/60 overflow-hidden">
              <div className="overflow-x-auto">
                <div className="min-w-[640px]">
                  <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-muted/30 text-xs font-medium text-muted-foreground">
                    <div className="col-span-3">Leave Type</div>
                    <div className="col-span-2">Dates</div>
                    <div className="col-span-1">Days</div>
                    <div className="col-span-2">Status</div>
                    <div className="col-span-2">Reason</div>
                    <div className="col-span-2 text-right">Actions</div>
                  </div>
                  <div className="divide-y divide-border/60">
                    {filtered.map((lr) => {
                      const Icon = statusIcon[lr.status] || Clock;
                      const days = Math.max(1, Math.round((new Date(lr.end_date).getTime() - new Date(lr.start_date).getTime()) / 86400000) + 1);
                      const cancelInfo = canCancelLeave(lr, settings);
                      return (
                        <div
                          key={lr.id}
                          className="grid grid-cols-12 gap-4 px-4 py-3 items-center hover:bg-muted/20 transition-colors"
                        >
                          <div className="col-span-3 flex items-center gap-2">
                            <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                              <Icon className="h-4 w-4 text-primary" />
                            </div>
                            <span className="font-medium text-sm truncate">{leaveLabel(lr.type)}</span>
                          </div>
                          <div className="col-span-2 text-xs text-muted-foreground whitespace-nowrap">
                            {lr.start_date} → {lr.end_date}
                          </div>
                          <div className="col-span-1 text-xs tabular-nums">{days}</div>
                          <div className="col-span-2">
                            <Badge variant="outline" className={statusStyle[lr.status] || ""}>
                              {lr.status}
                            </Badge>
                          </div>
                          <div className="col-span-2 text-xs text-muted-foreground truncate">{lr.reason || "—"}</div>
                          <div className="col-span-2 flex items-center justify-end gap-1">
                            {lr.status === "approved" && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => downloadLetter(lr)}
                                title="Download approval letter"
                                className="h-8 w-8"
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                            )}
                            {lr.status === "pending" && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    disabled={!cancelInfo.allowed}
                                    title={cancelInfo.reason || "Cancel request"}
                                    className="h-8 w-8"
                                  >
                                    <XCircle className="h-4 w-4 text-destructive" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Cancel Leave Request</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      {cancelInfo.reason || "Are you sure you want to cancel this pending leave request?"}
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Keep Request</AlertDialogCancel>
                                    <AlertDialogAction onClick={handleCancel} disabled={cancellingId === lr.id}>
                                      {cancellingId === lr.id ? "Cancelling..." : "Yes, Cancel"}
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => navigate(`/employee/leave/${lr.id}`)}
                              className="h-8 w-8"
                            >
                              <FileText className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </SectionCard>
      </div>
    </PageBackground>
  );
}
