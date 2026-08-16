import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/employee/PageHeader";
import { StatCard, SectionCard } from "@/components/employee/StatCard";
import { LeaveBalanceCard } from "@/components/employee/LeaveBalanceCard";
import { useEmployeeSession, clearEmployeeSession } from "@/hooks/useEmployeeSession";
import {
  fetchMyLeaves,
  computeLeaveBalance,
  fetchLeaveTypes,
  fetchLeavePolicies,
  fetchEmployeeLeaveBalances,
  fetchLeaveSettings,
  type LeaveRow,
  leaveLabel,
  type LeaveTypeRow,
  type LeavePolicyRow,
  type LeaveBalanceRow,
  type LeaveSettingsRow,
} from "@/lib/employeeApi";
import {
  CalendarOff,
  Plus,
  CheckCircle2,
  Clock,
  XCircle,
  ArrowLeft,
  CalendarDays,
  UserCheck,
  FileText,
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

const statusIcon: Record<string, any> = {
  pending: Clock,
  approved: CheckCircle2,
  rejected: XCircle,
  cancelled: XCircle,
};

export default function LeaveDashboard() {
  const { session } = useEmployeeSession();
  const navigate = useNavigate();
  const empId = session?.id;

  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeRow[]>([]);
  const [policies, setPolicies] = useState<LeavePolicyRow[]>([]);
  const [balances, setBalances] = useState<LeaveBalanceRow[]>([]);
  const [settings, setSettings] = useState<LeaveSettingsRow | null>(null);

  useEffect(() => {
    if (!empId) { navigate("/auth"); return; }
    const active = { current: true };
    (async () => {
      setLoading(true);
      try {
        const [lvs, lts, pols, bals, s] = await Promise.all([
          fetchMyLeaves(empId, session!.company_id!),
          fetchLeaveTypes(session!.company_id!),
          fetchLeavePolicies(session!.company_id!),
          fetchEmployeeLeaveBalances(empId, session!.company_id!),
          fetchLeaveSettings(session!.company_id!),
        ]);
        if (!active.current) return;
        setLeaves(lvs);
        setLeaveTypes(lts);
        setPolicies(pols);
        setBalances(bals);
        setSettings(s);
      } catch (e) {
        console.error(e);
        toast.error("Failed to load leave data");
      } finally {
        if (active.current) setLoading(false);
      }
    })();
    return () => { active.current = false; };
  }, [empId, session?.company_id, navigate]);

  const computedBalance = useMemo(() => computeLeaveBalance(leaves), [leaves]);

  const enrichedBalances = useMemo(() => {
    return leaveTypes.map((lt) => {
      const balance = balances.find((b) => b.leave_type_id === lt.id);
      const policy = policies.find((p) => p.leave_type_id === lt.id);
      const entitled = balance?.entitlement_days ?? policy?.entitlement_days ?? 0;
      const used = balance?.used_days ?? 0;
      const pending = leaves
        .filter((l) => l.type === lt.code && l.status === "pending")
        .reduce((sum, l) => {
          const days = Math.max(1, Math.round((new Date(l.end_date).getTime() - new Date(l.start_date).getTime()) / 86400000) + 1);
          return sum + days;
        }, 0);
      const remaining = Math.max(0, entitled - used);
      return {
        type: lt.name,
        color: lt.color || "#6366f1",
        icon: (lt.icon === "calendar" ? CalendarOff : lt.icon === "heart" ? Clock : CalendarOff) as any,
        entitled,
        used,
        pending,
        remaining,
      };
    });
  }, [leaveTypes, balances, policies, leaves]);

  const upcomingApproved = useMemo(() => {
    const today = new Date().toISOString().split("T")[0];
    return leaves
      .filter((l) => l.status === "approved" && l.start_date >= today)
      .sort((a, b) => a.start_date.localeCompare(b.start_date))
      .slice(0, 5);
  }, [leaves]);

  const pendingRequests = useMemo(() => {
    return leaves
      .filter((l) => l.status === "pending")
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [leaves]);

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
              <Button onClick={() => navigate("/employee/leave/apply")} className="gap-1.5">
                <Plus className="h-4 w-4" /> Apply for Leave
              </Button>
            </div>
          }
        />

        {}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-border/60 p-5 bg-card">
                <div className="flex items-center gap-3 mb-4">
                  <Skeleton className="h-12 w-12 rounded-xl" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 mb-4">
                  {Array.from({ length: 3 }).map((_, j) => (
                    <div key={j} className="text-center space-y-1">
                      <Skeleton className="h-6 w-8 mx-auto" />
                      <Skeleton className="h-3 w-10 mx-auto" />
                    </div>
                  ))}
                </div>
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        ) : enrichedBalances.length === 0 ? (
          <SectionCard title="Leave Balance" icon={UserCheck}>
            <p className="text-sm text-muted-foreground py-4">No leave types configured.</p>
          </SectionCard>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {enrichedBalances.map((bal, i) => (
              <LeaveBalanceCard key={i} {...bal} />
            ))}
          </div>
        )}

        {}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {}
          <SectionCard
            title="Upcoming Approved Leave"
            icon={CalendarDays}
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate("/employee/leave/history")} className="gap-1 text-primary">
                View all <FileText className="h-3.5 w-3.5" />
              </Button>
            }
          >
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-xl shrink-0" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-48" />
                    </div>
                  </div>
                ))}
              </div>
            ) : upcomingApproved.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">No upcoming approved leave.</p>
            ) : (
              <div className="space-y-3">
                {upcomingApproved.map((lr) => {
                  const Icon = statusIcon[lr.status] || Clock;
                  const days = Math.max(1, Math.round((new Date(lr.end_date).getTime() - new Date(lr.start_date).getTime()) / 86400000) + 1);
                  return (
                    <div
                      key={lr.id}
                      className="flex items-center justify-between rounded-xl border border-border/60 p-4 hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => navigate(`/employee/leave/${lr.id}`)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{leaveLabel(lr.type)}</p>
                          <p className="text-xs text-muted-foreground">
                            {lr.start_date} → {lr.end_date} · {days} day{days !== 1 ? "s" : ""}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className={statusStyle[lr.status] || ""}>
                        {lr.status}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>

          {}
          <SectionCard
            title="Pending Requests"
            icon={Clock}
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate("/employee/leave/history")} className="gap-1 text-primary">
                View all <FileText className="h-3.5 w-3.5" />
              </Button>
            }
          >
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-xl shrink-0" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-48" />
                    </div>
                  </div>
                ))}
              </div>
            ) : pendingRequests.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">No pending requests.</p>
            ) : (
              <div className="space-y-3">
                {pendingRequests.map((lr) => {
                  const days = Math.max(1, Math.round((new Date(lr.end_date).getTime() - new Date(lr.start_date).getTime()) / 86400000) + 1);
                  return (
                    <div
                      key={lr.id}
                      className="flex items-center justify-between rounded-xl border border-border/60 p-4 hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => navigate(`/employee/leave/${lr.id}`)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-warning/10 flex items-center justify-center">
                          <Clock className="h-5 w-5 text-warning" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{leaveLabel(lr.type)}</p>
                          <p className="text-xs text-muted-foreground">
                            {lr.start_date} → {lr.end_date} · {days} day{days !== 1 ? "s" : ""}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className={statusStyle[lr.status] || ""}>
                        {lr.status}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>

        {}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard label="Entitled" value={computedBalance.entitled} icon={CalendarOff} color="#6366f1" />
          <StatCard label="Used" value={computedBalance.used} icon={CheckCircle2} color="#22c55e" />
          <StatCard label="Pending" value={computedBalance.pending} icon={Clock} color="#eab308" />
          <StatCard label="Remaining" value={computedBalance.remaining} icon={CalendarOff} color="#3b82f6" />
        </div>
      </div>
    </PageBackground>
  );
}
