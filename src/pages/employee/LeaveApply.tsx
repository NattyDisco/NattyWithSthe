import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/employee/PageHeader";
import { SectionCard } from "@/components/employee/StatCard";
import { LeaveRequestForm } from "@/components/employee/LeaveRequestForm";
import { useEmployeeSession } from "@/hooks/useEmployeeSession";
import {
  fetchLeaveTypes,
  fetchLeavePolicies,
  fetchLeaveSettings,
  fetchEmployeeLeaveBalances,
  fetchMyLeaves,
  type LeaveTypeRow,
  type LeavePolicyRow,
  type LeaveSettingsRow,
  type LeaveBalanceRow,
} from "@/lib/employeeApi";
import { submitLeaveRequest, checkLeaveOverlap } from "@/lib/leave/leaveApi";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { PageBackground } from "@/components/PageBackground";

export default function LeaveApply() {
  const { session } = useEmployeeSession();
  const navigate = useNavigate();
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeRow[]>([]);
  const [policies, setPolicies] = useState<LeavePolicyRow[]>([]);
  const [settings, setSettings] = useState<LeaveSettingsRow | null>(null);
  const [balances, setBalances] = useState<LeaveBalanceRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session?.company_id) return;
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [lts, pols, s, bals] = await Promise.all([
          fetchLeaveTypes(session.company_id!),
          fetchLeavePolicies(session.company_id!),
          fetchLeaveSettings(session.company_id!),
          fetchEmployeeLeaveBalances(session.id, session.company_id!),
        ]);
        if (active) {
          setLeaveTypes(lts);
          setPolicies(pols);
          setSettings(s);
          setBalances(bals);
        }
      } catch (e) {
        console.error(e);
        toast.error("Failed to load leave configuration");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [session?.company_id]);

  const handleSubmit = async (data: {
    type: string;
    start_date: string;
    end_date: string;
    reason: string;
    documents: File[];
  }) => {
    if (!session) return;

    const selectedType = leaveTypes.find((t) => t.code === data.type);
    const balance = balances.find((b) => b.leave_type_id === selectedType?.id);
    const totalDays =
      data.start_date && data.end_date && data.end_date >= data.start_date
        ? Math.max(1, Math.round((new Date(data.end_date).getTime() - new Date(data.start_date).getTime()) / 86400000) + 1)
        : 0;

    if (balance && settings?.balance_check_required) {
      const remaining = balance.current_balance - balance.pending_days;
      if (totalDays > remaining) {
        toast.error(`Insufficient balance. Remaining: ${remaining.toFixed(1)} days, Requested: ${totalDays} days`);
        return;
      }
    }

    try {
      const overlap = await checkLeaveOverlap(session.id, session.company_id!, data.start_date, data.end_date);
      if (overlap) {
        toast.error("Leave request conflict", {
          description: "You already have a leave request covering part or all of these dates. Please review your existing leave requests.",
        });
        return;
      }

      const created = await submitLeaveRequest({
        company_id: session.company_id!,
        employee_id: session.id,
        employee_name: session.name,
        type: data.type,
        start_date: data.start_date,
        end_date: data.end_date,
        reason: data.reason || null,
        status: "pending",
      });

      if (data.documents.length > 0) {
        await Promise.all(
          data.documents.map((file) => uploadLeaveDocument(session.company_id!, created.id, session.id, file))
        );
      }

      toast.success("Leave request submitted successfully", {
        description: "Your request has been sent to the administrator for review.",
      });
      navigate("/employee/leave");
    } catch (e: any) {
      toast.error(e?.message || "Failed to submit");
    }
  };

  if (!session) return null;

  return (
    <PageBackground variant="employee-leave">
      <div className="space-y-6">
        <PageHeader
          title="Apply for Leave"
          subtitle="Submit a new leave request for approval."
          icon={undefined}
          actions={
            <Button variant="outline" size="sm" onClick={() => navigate("/employee/leave")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          }
        />

        <div className="max-w-3xl mx-auto w-full">
          {loading ? (
            <SectionCard>
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            </SectionCard>
          ) : (
            <SectionCard>
              <LeaveRequestForm
                mode="employee"
                companyId={session.company_id!}
                employeeId={session.id}
                employeeName={session.name}
                leaveTypes={leaveTypes}
                policies={policies}
                leaveSettings={settings}
                balances={balances}
                onSubmit={handleSubmit}
                submitLabel="Submit Request"
              />
            </SectionCard>
          )}
        </div>
      </div>
    </PageBackground>
  );
}
