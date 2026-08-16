import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/employee/PageHeader";
import { SectionCard } from "@/components/employee/StatCard";
import { useEmployeeSession } from "@/hooks/useEmployeeSession";
import {
  fetchMyLeaves,
  fetchLeaveApprovals,
  fetchLeaveDocuments,
  fetchLeaveAuditLogs,
  leaveLabel,
  type LeaveRow,
  type LeaveApprovalRow,
  type LeaveDocumentRow,
  type LeaveAuditLogRow,
} from "@/lib/employeeApi";
import {
  ArrowLeft,
  Download,
  FileText,
  UserCheck,
  MessageSquare,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PageBackground } from "@/components/PageBackground";

const statusStyle: Record<string, string> = {
  pending: "bg-warning/15 text-warning border-warning/30",
  approved: "bg-success/15 text-success border-success/30",
  rejected: "bg-destructive/15 text-destructive border-destructive/30",
  cancelled: "bg-muted/15 text-muted-foreground border-muted/30",
};

const actionIcon: Record<string, any> = {
  submitted: AlertCircle,
  approved: CheckCircle2,
  rejected: XCircle,
  cancelled: XCircle,
  commented: MessageSquare,
};

export default function LeaveDetails() {
  const { id } = useParams<{ id: string }>();
  const { session } = useEmployeeSession();
  const navigate = useNavigate();

  const [leave, setLeave] = useState<LeaveRow | null>(null);
  const [approvals, setApprovals] = useState<LeaveApprovalRow[]>([]);
  const [documents, setDocuments] = useState<LeaveDocumentRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<LeaveAuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id || !session) return;
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const leaves = await fetchMyLeaves(session.id, session.company_id!);
        const lr = leaves.find((l) => l.id === id);
        if (!lr) {
          toast.error("Leave request not found");
          navigate("/employee/leave/history");
          return;
        }
        if (!active) return;
        setLeave(lr);

        const [appr, docs, logs] = await Promise.all([
          fetchLeaveApprovals(id, session.company_id!),
          fetchLeaveDocuments(id, session.company_id!),
          fetchLeaveAuditLogs(id, session.company_id!),
        ]);
        if (!active) return;
        setApprovals(appr);
        setDocuments(docs);
        setAuditLogs(logs);
      } catch (e) {
        console.error(e);
        toast.error("Failed to load leave details");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [id, session, navigate]);

  const days = useMemo(() => {
    if (!leave) return 0;
    return Math.max(1, Math.round((new Date(leave.end_date).getTime() - new Date(leave.start_date).getTime()) / 86400000) + 1);
  }, [leave]);

  const downloadLetter = () => {
    if (!leave) return;
    const w = window.open("", "_blank", "width=800,height=600");
    if (!w) return;
    w.document.write(`<html><head><title>Leave Approval</title></head><body style="font-family:Arial;padding:32px;color:#111">
      <h2 style="text-align:center;border-bottom:2px solid #16a34a;padding-bottom:8px">LEAVE ${leave.status.toUpperCase()} LETTER</h2>
      <p style="margin-top:24px">Dear <b>${leave.employee_name}</b>,</p>
      <p>Your request for <b>${leaveLabel(leave.type)}</b> from <b>${leave.start_date}</b> to <b>${leave.end_date}</b> (${days} day(s)) has been <b>${leave.status}</b>.</p>
      ${leave.reason ? `<p><b>Reason:</b> ${leave.reason}</p>` : ""}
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
          title="Leave Request Details"
          subtitle={leave ? `${leaveLabel(leave.type)} — ${leave.start_date} to ${leave.end_date}` : undefined}
          icon={FileText}
          actions={
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate("/employee/leave/history")} className="gap-1.5">
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              {leave?.status === "approved" && (
                <Button variant="outline" size="sm" onClick={downloadLetter} className="gap-1.5">
                  <Download className="h-4 w-4" /> Download Letter
                </Button>
              )}
            </div>
          }
        />

        {loading || !leave ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <SectionCard>
                <div className="space-y-3">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </SectionCard>
            </div>
            <div className="space-y-4">
              <Skeleton className="h-48 w-full rounded-2xl" />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {}
            <div className="lg:col-span-2 space-y-6">
              <SectionCard title="Request Information" icon={FileText}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Leave Type</p>
                    <p className="font-medium text-sm">{leaveLabel(leave.type)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Status</p>
                    <Badge variant="outline" className={statusStyle[leave.status] || ""}>
                      {leave.status}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Start Date</p>
                    <p className="font-medium text-sm">{leave.start_date}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">End Date</p>
                    <p className="font-medium text-sm">{leave.end_date}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Working Days</p>
                    <p className="font-medium text-sm">{days}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Submitted On</p>
                    <p className="font-medium text-sm">{new Date(leave.created_at).toLocaleDateString()}</p>
                  </div>
                  {leave.reason && (
                    <div className="sm:col-span-2">
                      <p className="text-xs text-muted-foreground">Reason</p>
                      <p className="font-medium text-sm">{leave.reason}</p>
                    </div>
                  )}
                </div>
              </SectionCard>

              {}
              <SectionCard title="Approval Timeline" icon={UserCheck}>
                {approvals.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4">No approval steps recorded yet.</p>
                ) : (
                  <div className="space-y-4">
                    {approvals.map((appr, i) => {
                      const Icon = actionIcon[appr.action] || Clock;
                      return (
                        <div key={appr.id} className="flex gap-4">
                          <div className="flex flex-col items-center">
                            <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${appr.action === "approved" ? "bg-success/15 text-success" : appr.action === "rejected" ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground"}`}>
                              <Icon className="h-5 w-5" />
                            </div>
                            {i < approvals.length - 1 && <div className="w-px h-8 bg-border/60 mt-2" />}
                          </div>
                          <div className="flex-1 pb-4">
                            <div className="flex items-center justify-between">
                              <p className="font-medium text-sm">{appr.approver_name}</p>
                              <span className="text-xs text-muted-foreground">
                                {appr.approved_at ? new Date(appr.approved_at).toLocaleDateString() : "Pending"}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground">{appr.approver_role} · Level {appr.level}</p>
                            {appr.comments && (
                              <p className="text-sm text-muted-foreground mt-1 italic">"{appr.comments}"</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </SectionCard>

              {}
              <SectionCard title="Status History" icon={Clock}>
                {auditLogs.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4">No status changes recorded.</p>
                ) : (
                  <div className="space-y-3">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="flex items-center justify-between rounded-xl border border-border/60 px-4 py-3">
                        <div>
                          <p className="text-sm font-medium capitalize">{log.action}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(log.created_at).toLocaleString()}
                          </p>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {log.action}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </SectionCard>
            </div>

            {}
            <div className="space-y-6">
              {}
              <SectionCard title="Documents" icon={FileText}>
                {documents.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-2">No documents attached.</p>
                ) : (
                  <div className="space-y-2">
                    {documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="h-4 w-4 text-primary shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{doc.file_name}</p>
                            <p className="text-xs text-muted-foreground">{doc.document_type}</p>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" asChild className="shrink-0">
                          <a href={doc.file_url} target="_blank" rel="noreferrer" download>
                            <Download className="h-4 w-4" />
                          </a>
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </SectionCard>

              {}
              <SectionCard title="Quick Actions" icon={Clock}>
                <div className="space-y-2">
                  {leave.status === "approved" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={downloadLetter}
                      className="w-full gap-1.5"
                    >
                      <Download className="h-4 w-4" /> Download Approval Letter
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/employee/leave/history")}
                    className="w-full gap-1.5"
                  >
                    <FileText className="h-4 w-4" /> View All History
                  </Button>
                </div>
              </SectionCard>
            </div>
          </div>
        )}
      </div>
    </PageBackground>
  );
}
