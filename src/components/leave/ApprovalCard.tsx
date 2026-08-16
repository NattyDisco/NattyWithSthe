import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Check, X, Clock, User, Calendar, FileText, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useEmployees } from "@/context/EmployeeContext";
import { createLeaveNotification } from "@/lib/leave/leaveApi";

const leaveTypeLabels: Record<string, string> = {
  annual: "Annual Leave",
  sick: "Sick Leave",
  compassionate: "Compassionate Leave",
  maternity: "Maternity Leave",
  paternity: "Paternity Leave",
  unpaid: "Unpaid Leave",
  study: "Study Leave",
  other: "Other",
};

const statusStyles: Record<string, string> = {
  pending: "bg-warning/15 text-warning border-warning/30",
  approved: "bg-success/15 text-success border-success/30",
  rejected: "bg-destructive/15 text-destructive border-destructive/30",
};

interface LeaveRequest {
  id: string;
  employee_id: string;
  employee_name: string;
  department?: string;
  type: string;
  start_date: string;
  end_date: string;
  reason: string | null;
  status: string;
  working_days?: number;
  balance?: number;
  created_at: string;
}

interface ApprovalCardProps {
  request: LeaveRequest;
  onAction?: () => void;
  compact?: boolean;
}

export function ApprovalCard({ request, onAction, compact = false }: ApprovalCardProps) {
  const { employees } = useEmployees();
  const [comment, setComment] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [showComment, setShowComment] = useState(false);

  const emp = employees.find(e => e.id === request.employee_id);
  const balance = request.balance ?? (emp ? 20 : 0);
  const leaveTypeLabel = leaveTypeLabels[request.type] || request.type;
  const isOverLimit = balance <= 0;

  const workingDays = request.working_days ?? calculateWorkingDays(request.start_date, request.end_date);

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

  const handleAction = async (status: "approved" | "rejected") => {
    setActionLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("leave_requests")
        .update({
          status,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          comment: comment || null,
        })
        .eq("id", request.id);

      if (error) throw error;

      const emp = (await supabase.from("employees").select("user_id, company_id").eq("id", request.employee_id).maybeSingle()).data;
      if (emp?.user_id && emp?.company_id) {
        await createLeaveNotification({
          companyId: emp.company_id,
          userId: emp.user_id,
          type: status === "approved" ? "leave_approved" : "leave_rejected",
          title: `Leave Request ${status === "approved" ? "Approved" : "Rejected"}`,
          message: `Your ${leaveTypeLabel} request from ${request.start_date} to ${request.end_date} has been ${status}.`,
          data: { leave_request_id: request.id, status },
        });
      }

      toast.success(`Leave request ${status}`);
      setComment("");
      setShowComment(false);
      onAction?.();
    } catch (err) {
      toast.error("Failed to update request");
    } finally {
      setActionLoading(false);
    }
  };

  if (compact) {
    return (
      <Card className={cn("border-border/60 shadow-sm hover:shadow-md transition-all duration-200", request.status === "pending" && "border-warning/30")}>
        <CardContent className={cn("p-4", compact ? "" : "pt-6")}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span className="font-medium text-sm truncate">{request.employee_name}</span>
                <Badge variant="outline" className={cn("text-[10px]", statusStyles[request.status] || "")}>
                  {request.status}
                </Badge>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="capitalize">{leaveTypeLabel}</span>
                <span>{request.start_date} → {request.end_date}</span>
                <span>{working_days} days</span>
              </div>
            </div>
            {request.status === "pending" && (
              <div className="flex gap-1 shrink-0">
                <Button size="sm" variant="outline" className="text-success border-success/30 hover:bg-success/10" onClick={() => handleAction("approved")} disabled={actionLoading}>
                  <Check className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant="outline" className="text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => handleAction("rejected")} disabled={actionLoading}>
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("border-border/60 shadow-sm hover:shadow-md transition-all duration-200 animate-enter", request.status === "pending" && "border-warning/30")}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              {request.employee_name}
            </CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className={cn(statusStyles[request.status] || "")}>
                {request.status}
              </Badge>
              <Badge variant="secondary" className="capitalize">
                {leaveTypeLabel}
              </Badge>
            </div>
          </div>
          {isOverLimit && (
            <Badge variant="destructive" className="shrink-0">
              <AlertTriangle className="h-3 w-3 mr-1" /> No Balance
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">From</p>
              <p className="font-medium">{request.start_date}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">To</p>
              <p className="font-medium">{request.end_date}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Working Days</p>
              <p className="font-medium">{workingDays}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Balance</p>
              <p className={cn("font-medium", isOverLimit ? "text-destructive" : "text-success")}>{balance} days</p>
            </div>
          </div>
        </div>

        {request.department && (
          <div className="text-sm">
            <span className="text-muted-foreground">Department:</span>{" "}
            <span className="font-medium">{request.department}</span>
          </div>
        )}

        {request.reason && (
          <div className="text-sm">
            <span className="text-muted-foreground">Reason:</span>{" "}
            <span className="font-medium">{request.reason}</span>
          </div>
        )}

        {request.status === "pending" && (
          <div className="space-y-3 pt-2 border-t border-border/40">
            {!showComment && (
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="text-success border-success/30 hover:bg-success/10 flex-1" onClick={() => handleAction("approved")} disabled={actionLoading || isOverLimit}>
                  <Check className="h-4 w-4 mr-1.5" /> Approve
                </Button>
                <Button size="sm" variant="outline" className="text-destructive border-destructive/30 hover:bg-destructive/10 flex-1" onClick={() => { setShowComment(true); }} disabled={actionLoading}>
                  <X className="h-4 w-4 mr-1.5" /> Reject
                </Button>
              </div>
            )}
            {showComment && (
              <div className="space-y-2">
                <Textarea
                  placeholder="Add a comment (required for rejection)..."
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  className="resize-none"
                  rows={2}
                />
                <div className="flex gap-2">
                  <Button size="sm" variant="default" onClick={() => handleAction("approved")} disabled={actionLoading} className="flex-1">
                    {actionLoading ? "..." : "Approve"}
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => handleAction("rejected")} disabled={actionLoading || !comment.trim()} className="flex-1">
                    {actionLoading ? "..." : "Reject"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { setShowComment(false); setComment(""); }}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default ApprovalCard;