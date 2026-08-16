import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/context/CompanyContext";
import { PageBackground } from "@/components/PageBackground";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { notifyLeaveEvent } from "@/lib/notifications/leaveNotifications";
import {
  Users,
  CalendarOff,
  TrendingUp,
  AlertTriangle,
  Clock,
  CheckCircle,
  CheckSquare,
  XCircle,
  FileText,
  Download,
  Filter,
  Search,
  Bell,
} from "lucide-react";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { toast } from "sonner";

interface LeaveStats {
  total_requests: number;
  pending_requests: number;
  approved_requests: number;
  rejected_requests: number;
  total_days_approved: number;
  total_days_pending: number;
}

interface DepartmentStat {
  department: string;
  total_requests: number;
  approved_requests: number;
  pending_requests: number;
  total_days: number;
  avg_days_per_request: number;
}

interface MonthlyTrend {
  month: string;
  requests: number;
  approved_days: number;
}

function LeaveDashboardContent() {
  const navigate = useNavigate();
  const { company } = useCompany();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<LeaveStats | null>(null);
  const [departmentStats, setDepartmentStats] = useState<DepartmentStat[]>([]);
  const [monthlyTrend, setMonthlyTrend] = useState<MonthlyTrend[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([]);
  const [recentRequests, setRecentRequests] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [lowBalanceEmployees, setLowBalanceEmployees] = useState<any[]>([]);

  useEffect(() => {
    if (company?.id) {
      loadDashboardData();
    }
  }, [company?.id]);

  const loadDashboardData = async () => {
    if (!company?.id) return;
    setLoading(true);
    try {
      const { data: requests, error } = await supabase
        .from("leave_requests")
        .select("*")
        .eq("company_id", company.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const allRequests = requests || [];
      const now = new Date();
      const sixMonthsAgo = startOfMonth(subMonths(now, 5));

      setStats({
        total_requests: allRequests.length,
        pending_requests: allRequests.filter((r) => r.status === "pending").length,
        approved_requests: allRequests.filter((r) => r.status === "approved").length,
        rejected_requests: allRequests.filter((r) => r.status === "rejected").length,
        total_days_approved: allRequests
          .filter((r) => r.status === "approved")
          .reduce((sum, r) => sum + calculateDays(r.start_date, r.end_date), 0),
        total_days_pending: allRequests
          .filter((r) => r.status === "pending")
          .reduce((sum, r) => sum + calculateDays(r.start_date, r.end_date), 0),
      });

      const deptMap = new Map<string, any>();
      allRequests.forEach((r) => {
        const dept = r.department || "Unknown";
        if (!deptMap.has(dept)) {
          deptMap.set(dept, {
            department: dept,
            total_requests: 0,
            approved_requests: 0,
            pending_requests: 0,
            total_days: 0,
          });
        }
        const d = deptMap.get(dept)!;
        d.total_requests++;
        if (r.status === "approved") {
          d.approved_requests++;
          d.total_days += calculateDays(r.start_date, r.end_date);
        } else if (r.status === "pending") {
          d.pending_requests++;
        }
      });
      setDepartmentStats(
        Array.from(deptMap.values()).map((d) => ({
          ...d,
          avg_days_per_request: d.approved_requests > 0 ? d.total_days / d.approved_requests : 0,
        }))
      );

      const monthlyMap = new Map<string, { requests: number; approved_days: number }>();
      allRequests
        .filter((r) => new Date(r.created_at) >= sixMonthsAgo)
        .forEach((r) => {
          const monthKey = format(new Date(r.created_at), "MMM yyyy");
          if (!monthlyMap.has(monthKey)) {
            monthlyMap.set(monthKey, { requests: 0, approved_days: 0 });
          }
          const m = monthlyMap.get(monthKey)!;
          m.requests++;
          if (r.status === "approved") {
            m.approved_days += calculateDays(r.start_date, r.end_date);
          }
        });
      setMonthlyTrend(
        Array.from(monthlyMap.entries())
          .map(([month, data]) => ({ month, ...data }))
          .slice(-6)
      );

      setPendingApprovals(allRequests.filter((r) => r.status === "pending").slice(0, 10));
      setRecentRequests(allRequests.slice(0, 10));

      const { data: lowBalances } = await supabase
        .from("employee_leave_balances")
        .select("*")
        .eq("company_id", company.id)
        .lt("current_balance", 0)
        .order("current_balance");
      setLowBalanceEmployees(lowBalances || []);
    } catch (error) {
      console.error("Error loading dashboard:", error);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const calculateDays = (start: string, end: string) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    return Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-info to-primary bg-clip-text text-transparent">HR Leave Dashboard</h1>
          <p className="text-muted-foreground">Company-wide leave analytics and management</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/leave-approvals")} className="w-full sm:w-auto">
            <CheckSquare className="mr-2 h-4 w-4" />
            Pending Approvals
          </Button>
          <Button onClick={() => navigate("/hr/leave-reports")} className="w-full sm:w-auto">
            <FileText className="mr-2 h-4 w-4" />
            View Reports
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-primary/15 border-primary/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-primary font-medium">Total Requests</p>
                <p className="text-2xl font-bold text-primary">{stats?.total_requests || 0}</p>
              </div>
              <FileText className="h-8 w-8 text-primary/70" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-warning/15 border-warning/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-warning font-medium">Pending</p>
                <p className="text-2xl font-bold text-warning">{stats?.pending_requests || 0}</p>
              </div>
              <Clock className="h-8 w-8 text-warning/70" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-success/15 border-success/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-success font-medium">Approved</p>
                <p className="text-2xl font-bold text-success">{stats?.approved_requests || 0}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-success/70" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-accent/15 border-accent/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-accent font-medium">Days Approved</p>
                <p className="text-2xl font-bold text-accent">{stats?.total_days_approved || 0}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-accent/70" />
            </div>
          </CardContent>
        </Card>
      </div>

      {lowBalanceEmployees.length > 0 && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Low Balance Alert
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {lowBalanceEmployees.map((emp) => (
                <div key={emp.id} className="flex items-center justify-between p-3 rounded-lg border border-destructive/20 bg-destructive/5">
                  <span className="font-medium">{emp.employee_name}</span>
                  <Badge variant="outline" className="text-destructive border-destructive/30 bg-destructive/10">
                    Balance: {emp.current_balance}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 bg-muted/50">
          <TabsTrigger value="pending" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Pending Approvals</TabsTrigger>
          <TabsTrigger value="departments" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Departments</TabsTrigger>
          <TabsTrigger value="trends" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Trends</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-warning" />
                  Pending Approvals ({pendingApprovals.length})
                </CardTitle>
                <div className="flex gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search by name..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-8 h-9 w-full sm:w-64 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      const pending = pendingApprovals;
                      for (const req of pending) {
                        await notifyLeaveEvent({
                          companyId: company.id,
                          type: "leave_approval_reminder",
                          employeeId: req.employee_id,
                          employeeName: req.employee_name,
                        });
                      }
                      toast.success(`Sent reminders for ${pending.length} pending requests`);
                    }}
                  >
                    <Bell className="mr-2 h-4 w-4" />
                    Notify All Pending
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {pendingApprovals.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-2 text-success" />
                  <p>All caught up! No pending approvals.</p>
                </div>
              ) : pendingApprovals.filter((req) => req.employee_name?.toLowerCase().includes(searchTerm.toLowerCase())).length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Search className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                  <p>No pending approvals match your search.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingApprovals.filter((req) => req.employee_name?.toLowerCase().includes(searchTerm.toLowerCase())).map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer"
                      onClick={() => navigate(`/employee/leave/${req.id}`)}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{req.employee_name}</span>
                          <Badge variant="outline">{req.department}</Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>{req.type}</span>
                          <span>
                            {format(new Date(req.start_date), "MMM dd")} - {format(new Date(req.end_date), "MMM dd")}
                          </span>
                          <span>
                            {calculateDays(req.start_date, req.end_date)} days
                          </span>
                        </div>
                      </div>
                      <Badge className="bg-warning/20 text-warning border-warning/30">Pending</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="departments">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Department Statistics</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => navigate("/hr/departments")}>
                  View All
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {departmentStats.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                  <p>No department data available</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Department</TableHead>
                        <TableHead>Total</TableHead>
                        <TableHead>Approved</TableHead>
                        <TableHead>Pending</TableHead>
                        <TableHead>Days</TableHead>
                        <TableHead>Avg Days</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {departmentStats.map((dept) => (
                        <TableRow key={dept.department}>
                          <TableCell className="font-medium">{dept.department}</TableCell>
                          <TableCell>{dept.total_requests}</TableCell>
                          <TableCell>{dept.approved_requests}</TableCell>
                          <TableCell>{dept.pending_requests}</TableCell>
                          <TableCell>{dept.total_days}</TableCell>
                          <TableCell>{dept.avg_days_per_request.toFixed(1)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trends">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Monthly Leave Trends</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => navigate("/hr/leave-reports")}>
                  <Download className="mr-2 h-4 w-4" />
                  View All
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {monthlyTrend.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <TrendingUp className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                  <p>No trend data available</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {monthlyTrend.map((trend) => (
                    <div key={trend.month} className="flex items-center justify-between">
                      <span className="font-medium w-24">{trend.month}</span>
                      <div className="flex-1 mx-4">
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all"
                            style={{ width: `${Math.min(100, (trend.approved_days / 100) * 100)}%` }}
                          />
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-medium">{trend.approved_days} days</span>
                        <span className="text-xs text-muted-foreground ml-2">({trend.requests} reqs)</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

const LeaveDashboard = () => (
  <ProtectedRoute allowedRoles={["super_admin", "admin", "manager"]}>
    <PageBackground variant="reports">
      <div className="container mx-auto p-4 sm:p-6">
        <LeaveDashboardContent />
      </div>
    </PageBackground>
  </ProtectedRoute>
);

export default LeaveDashboard;
