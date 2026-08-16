import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/context/CompanyContext";
import { useEmployees } from "@/context/EmployeeContext";
import {
  Clock,
  CheckSquare,
  Tag,
  FileText,
  Scale,
  Settings2,
  CalendarDays,
  Calendar as CalendarIcon,
  ArrowLeft,
  Plus,
  Users,
  TrendingUp,
  AlertTriangle,
  CalendarCheck,
  CalendarX,
  UserCheck,
  Briefcase,
} from "lucide-react";
import { toast } from "sonner";
import { PageBackground } from "@/components/PageBackground";
import { ProtectedRoute } from "@/components/ProtectedRoute";

function LeaveManagementDashboard() {
  const { company } = useCompany();
  const { employees } = useEmployees();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalRequests: 0,
    pendingApprovals: 0,
    approvedRequests: 0,
    rejectedRequests: 0,
    employeesOnLeave: 0,
    upcomingLeave: 0,
    totalLeaveTypes: 0,
    lowBalanceEmployees: 0,
  });
  const [recentRequests, setRecentRequests] = useState<any[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([]);
  const [upcomingLeaves, setUpcomingLeaves] = useState<any[]>([]);

  const companyId = company?.id;

  useEffect(() => {
    if (companyId) loadDashboardData();
  }, [companyId]);

  const loadDashboardData = async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [requestsRes, typesRes, balancesRes] = await Promise.all([
        supabase.from("leave_requests").select("*").eq("company_id", companyId).order("created_at", { ascending: false }),
        supabase.from("leave_types").select("*").eq("company_id", companyId).eq("is_active", true),
        supabase.from("employee_leave_balances").select("*").eq("company_id", companyId),
      ]);

      const requests = requestsRes.data || [];
      const leaveTypes = typesRes.data || [];
      const balances = balancesRes.data || [];

      const today = new Date();
      const nextMonth = new Date(today);
      nextMonth.setMonth(nextMonth.getMonth() + 1);

      const approvedLeaves = requests.filter(r => r.status === "approved");
      const pendingLeaves = requests.filter(r => r.status === "pending");

      const employeesCurrentlyOnLeave = new Set(
        approvedLeaves
          .filter(r => new Date(r.start_date) <= today && new Date(r.end_date) >= today)
          .map(r => r.employee_id)
      ).size;

      const upcomingLeaves = requests.filter(r => {
        if (r.status !== "approved") return false;
        const start = new Date(r.start_date);
        return start >= today && start <= nextMonth;
      });

      const lowBalanceCount = new Set(
        balances.filter(b => (b.current_balance || 0) < 0).map(b => b.employee_id)
      ).size;

      setStats({
        totalRequests: requests.length,
        pendingApprovals: pendingLeaves.length,
        approvedRequests: approvedLeaves.length,
        rejectedRequests: requests.filter(r => r.status === "rejected").length,
        employeesOnLeave: employeesCurrentlyOnLeave,
        upcomingLeave: upcomingLeaves.length,
        totalLeaveTypes: leaveTypes.length,
        lowBalanceEmployees: lowBalanceCount,
      });

      setRecentRequests(requests.slice(0, 5));
      setPendingApprovals(pendingLeaves.slice(0, 5));
      setUpcomingLeaves(upcomingLeaves.slice(0, 5));
    } catch (error) {
      console.error("Error loading dashboard:", error);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, onClick }: any) => (
    <Card className="cursor-pointer hover:shadow-md transition-all" onClick={onClick}>
      <CardContent className="pt-4 pb-4 flex items-center gap-3">
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className="text-xl font-bold">{loading ? "..." : value}</p>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <PageBackground variant="leave">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Leave Management</h1>
            <p className="text-muted-foreground mt-1">Unified leave management dashboard.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Requests" value={stats.totalRequests} icon={Clock} color="bg-primary/15 text-primary" onClick={() => navigate("/leave-requests")} />
          <StatCard title="Pending Approvals" value={stats.pendingApprovals} icon={AlertTriangle} color="bg-warning/15 text-warning" onClick={() => navigate("/leave-approvals")} />
          <StatCard title="Approved" value={stats.approvedRequests} icon={CheckSquare} color="bg-success/15 text-success" onClick={() => navigate("/leave-requests")} />
          <StatCard title="Rejected" value={stats.rejectedRequests} icon={CalendarX} color="bg-destructive/15 text-destructive" onClick={() => navigate("/leave-requests")} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Employees On Leave" value={stats.employeesOnLeave} icon={UserCheck} color="bg-info/15 text-info" onClick={() => navigate("/team-calendar")} />
          <StatCard title="Upcoming Leave" value={stats.upcomingLeave} icon={CalendarCheck} color="bg-accent/15 text-accent" onClick={() => navigate("/team-calendar")} />
          <StatCard title="Leave Types" value={stats.totalLeaveTypes} icon={Tag} color="bg-primary/15 text-primary" onClick={() => navigate("/leave-types")} />
          <StatCard title="Low Balance" value={stats.lowBalanceEmployees} icon={Scale} color="bg-warning/15 text-warning" onClick={() => navigate("/leave-balances")} />
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: "New Leave Request", icon: Plus, path: "/leave-requests", color: "bg-primary/10 text-primary hover:bg-primary/20" },
                { label: "Approve Leave", icon: CheckSquare, path: "/leave-approvals", color: "bg-success/10 text-success hover:bg-success/20" },
                { label: "Manage Types", icon: Tag, path: "/leave-types", color: "bg-info/10 text-info hover:bg-info/20" },
                { label: "View Balances", icon: Scale, path: "/leave-balances", color: "bg-warning/10 text-warning hover:bg-warning/20" },
                { label: "Team Calendar", icon: CalendarIcon, path: "/team-calendar", color: "bg-accent/10 text-accent hover:bg-accent/20" },
                { label: "Holidays", icon: CalendarDays, path: "/public-holidays", color: "bg-destructive/10 text-destructive hover:bg-destructive/20" },
              ].map(action => (
                <Button
                  key={action.label}
                  variant="outline"
                  className={`h-auto py-3 flex flex-col items-center gap-2 ${action.color}`}
                  onClick={() => navigate(action.path)}
                >
                  <action.icon className="h-5 w-5" />
                  <span className="text-xs font-medium">{action.label}</span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Tabs Section */}
        <Tabs defaultValue="recent" className="space-y-4">
          <TabsList>
            <TabsTrigger value="recent">Recent Requests</TabsTrigger>
            <TabsTrigger value="pending">Pending Approvals</TabsTrigger>
            <TabsTrigger value="upcoming">Upcoming Leave</TabsTrigger>
          </TabsList>

          <TabsContent value="recent">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Recent Leave Requests</CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => navigate("/leave-requests")}>View All</Button>
                </div>
              </CardHeader>
              <CardContent>
                {recentRequests.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No leave requests yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Employee</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Dates</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recentRequests.map(req => (
                          <TableRow key={req.id}>
                            <TableCell className="font-medium">{req.employee_name}</TableCell>
                            <TableCell><Badge variant="secondary">{req.type}</Badge></TableCell>
                            <TableCell className="whitespace-nowrap">{req.start_date} to {req.end_date}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className={
                                req.status === "approved" ? "bg-success/15 text-success border-success/30" :
                                req.status === "pending" ? "bg-warning/15 text-warning border-warning/30" :
                                "bg-destructive/15 text-destructive border-destructive/30"
                              }>{req.status}</Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pending">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Pending Approvals</CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => navigate("/leave-approvals")}>View All</Button>
                </div>
              </CardHeader>
              <CardContent>
                {pendingApprovals.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No pending approvals.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Employee</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Dates</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pendingApprovals.map(req => (
                          <TableRow key={req.id}>
                            <TableCell className="font-medium">{req.employee_name}</TableCell>
                            <TableCell><Badge variant="secondary">{req.type}</Badge></TableCell>
                            <TableCell className="whitespace-nowrap">{req.start_date} to {req.end_date}</TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button size="sm" variant="outline" className="text-success" onClick={async () => {
                                  await supabase.from("leave_requests").update({ status: "approved" }).eq("id", req.id);
                                  toast.success("Approved");
                                  loadDashboardData();
                                }}>Approve</Button>
                                <Button size="sm" variant="outline" className="text-destructive" onClick={async () => {
                                  await supabase.from("leave_requests").update({ status: "rejected" }).eq("id", req.id);
                                  toast.success("Rejected");
                                  loadDashboardData();
                                }}>Reject</Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="upcoming">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Upcoming Team Leave</CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => navigate("/team-calendar")}>View All</Button>
                </div>
              </CardHeader>
              <CardContent>
                {upcomingLeaves.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No upcoming leave.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Employee</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Dates</TableHead>
                          <TableHead>Department</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {upcomingLeaves.map(req => (
                          <TableRow key={req.id}>
                            <TableCell className="font-medium">{req.employee_name}</TableCell>
                            <TableCell><Badge variant="secondary">{req.type}</Badge></TableCell>
                            <TableCell className="whitespace-nowrap">{req.start_date} to {req.end_date}</TableCell>
                            <TableCell>{req.department || "—"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Navigation Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { title: "Leave Requests", desc: "View and manage all leave requests", icon: Clock, path: "/leave-requests", color: "text-primary" },
            { title: "Leave Approvals", desc: "Review pending leave approvals", icon: CheckSquare, path: "/leave-approvals", color: "text-success" },
            { title: "Leave Types", desc: "Configure leave categories and rules", icon: Tag, path: "/leave-types", color: "text-info" },
            { title: "Leave Policies", desc: "Set entitlements and accrual rules", icon: FileText, path: "/leave-policies", color: "text-warning" },
            { title: "Leave Balances", desc: "Track employee leave balances", icon: Scale, path: "/leave-balances", color: "text-accent" },
            { title: "Leave Settings", desc: "Company-wide leave configuration", icon: Settings2, path: "/leave-settings", color: "text-destructive" },
            { title: "Public Holidays", desc: "Manage public holidays", icon: CalendarDays, path: "/public-holidays", color: "text-primary" },
            { title: "Team Calendar", desc: "Monthly team leave overview", icon: CalendarIcon, path: "/team-calendar", color: "text-success" },
          ].map(item => (
            <Card key={item.title} className="cursor-pointer hover:shadow-md transition-all" onClick={() => navigate(item.path)}>
              <CardContent className="pt-4 pb-4 flex items-center gap-3">
                <item.icon className={`h-8 w-8 ${item.color}`} />
                <div>
                  <p className="font-medium text-sm">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </PageBackground>
  );
}

export default function LeaveManagementIndex() {
  return (
    <ProtectedRoute allowedRoles={["super_admin", "admin", "manager"]}>
      <LeaveManagementDashboard />
    </ProtectedRoute>
  );
}
