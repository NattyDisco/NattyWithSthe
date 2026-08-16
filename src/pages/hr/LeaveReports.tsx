import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/context/CompanyContext";
import { useEmployees } from "@/context/EmployeeContext";
import { PageBackground } from "@/components/PageBackground";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { notifyLeaveEvent } from "@/lib/notifications/leaveNotifications";
import {
  Search,
  Bell,
  Download,
  FileSpreadsheet,
  FileJson,
  FileText,
  Filter,
  Calendar,
  Users,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import { format, subDays, startOfMonth, endOfMonth } from "date-fns";
import { toast } from "sonner";
import { exportLeaveData } from "@/lib/leave/leaveApi";

type ReportType = "employee_history" | "department" | "annual_utilization" | "sick_analysis" | "absenteeism" | "liability";

interface LeaveRequest {
  id: string;
  employee_id: string;
  employee_name: string;
  department: string;
  type: string;
  start_date: string;
  end_date: string;
  reason: string | null;
  status: string;
  created_at: string;
}

function LeaveReportsContent() {
  const navigate = useNavigate();
  const { company } = useCompany();
  const { employees } = useEmployees();
  const [loading, setLoading] = useState(true);
  const [reportType, setReportType] = useState<ReportType>("employee_history");
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<LeaveRequest[]>([]);
  const [dateFrom, setDateFrom] = useState(format(subDays(new Date(), 90), "yyyy-MM-dd"));
  const [dateTo, setDateTo] = useState(format(new Date(), "yyyy-MM-dd"));
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [employeeFilter, setEmployeeFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [departments, setDepartments] = useState<string[]>([]);

  useEffect(() => {
    if (company?.id) {
      loadData();
    }
  }, [company?.id]);

  useEffect(() => {
    applyFilters();
  }, [requests, dateFrom, dateTo, departmentFilter, typeFilter, employeeFilter, searchTerm]);

  const loadData = async () => {
    if (!company?.id) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("leave_requests")
        .select("*")
        .eq("company_id", company.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setRequests(data || []);

      const depts = new Set<string>((data || []).map((r) => r.department).filter(Boolean));
      setDepartments(Array.from(depts));
    } catch (error) {
      console.error("Error loading reports:", error);
      toast.error("Failed to load leave data");
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...requests];

    if (dateFrom) {
      filtered = filtered.filter((r) => r.start_date >= dateFrom);
    }
    if (dateTo) {
      filtered = filtered.filter((r) => r.end_date <= dateTo);
    }
    if (departmentFilter !== "all") {
      filtered = filtered.filter((r) => r.department === departmentFilter);
    }
    if (typeFilter !== "all") {
      filtered = filtered.filter((r) => r.type === typeFilter);
    }
    if (employeeFilter !== "all") {
      filtered = filtered.filter((r) => r.employee_id === employeeFilter);
    }
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.employee_name?.toLowerCase().includes(term) ||
          r.department?.toLowerCase().includes(term) ||
          r.type?.toLowerCase().includes(term) ||
          r.reason?.toLowerCase().includes(term)
      );
    }

    setFilteredRequests(filtered);
  };

  const calculateDays = (start: string, end: string) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    return Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1);
  };

  const totalDays = filteredRequests.reduce((sum, r) => sum + calculateDays(r.start_date, r.end_date), 0);
  const approvedCount = filteredRequests.filter((r) => r.status === "approved").length;
  const rejectedCount = filteredRequests.filter((r) => r.status === "rejected").length;

  const exportToCSV = async () => {
    try {
      const blob = await exportLeaveData(company!.id, "csv", { fromDate: dateFrom, toDate: dateTo, leaveTypeId: typeFilter !== "all" ? typeFilter : undefined });
      downloadBlob(blob, `leave-report-${reportType}-${dateFrom}-${dateTo}.csv`, "text/csv");
      toast.success("CSV exported successfully");
    } catch (e) {
      toast.error("Failed to export CSV");
    }
  };

  const exportToJSON = async () => {
    try {
      const blob = await exportLeaveData(company!.id, "csv", { fromDate: dateFrom, toDate: dateTo, leaveTypeId: typeFilter !== "all" ? typeFilter : undefined });
      downloadBlob(blob, `leave-report-${reportType}-${dateFrom}-${dateTo}.json`, "application/json");
      toast.success("JSON exported successfully");
    } catch (e) {
      toast.error("Failed to export JSON");
    }
  };

  const exportToPDF = async () => {
    try {
      const blob = await exportLeaveData(company!.id, "pdf", { fromDate: dateFrom, toDate: dateTo, leaveTypeId: typeFilter !== "all" ? typeFilter : undefined });
      downloadBlob(blob, `leave-report-${reportType}-${dateFrom}-${dateTo}.pdf`, "application/pdf");
      toast.success("PDF exported successfully");
    } catch (e) {
      toast.error("Failed to export PDF");
    }
  };

  const downloadBlob = (blob: Blob, filename: string, mimeType: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getReportTitle = () => {
    switch (reportType) {
      case "employee_history":
        return "Employee Leave History";
      case "department":
        return "Department Leave Report";
      case "annual_utilization":
        return "Annual Leave Utilization";
      case "sick_analysis":
        return "Sick Leave Analysis";
      case "absenteeism":
        return "Absenteeism Report";
      case "liability":
        return "Leave Liability Report";
      default:
        return "Leave Report";
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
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
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-accent to-info bg-clip-text text-transparent">Leave Reports</h1>
          <p className="text-muted-foreground">{getReportTitle()}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportToCSV} className="w-full sm:w-auto bg-success/10 text-success hover:bg-success/20 border-success/30">
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="outline" onClick={exportToJSON} className="w-full sm:w-auto bg-warning/10 text-warning hover:bg-warning/20 border-warning/30">
            <FileJson className="mr-2 h-4 w-4" />
            Export JSON
          </Button>
          <Button variant="outline" onClick={exportToPDF} className="w-full sm:w-auto bg-destructive/10 text-destructive hover:bg-destructive/20 border-destructive/30">
            <FileText className="mr-2 h-4 w-4" />
            Export PDF
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <Label htmlFor="report-type">Report Type</Label>
              <Select value={reportType} onValueChange={(v) => setReportType(v as ReportType)}>
                <SelectTrigger className="border-2 border-accent/30">
                  <SelectValue placeholder="Select report type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="employee_history">Employee Leave History</SelectItem>
                  <SelectItem value="department">Department Report</SelectItem>
                  <SelectItem value="annual_utilization">Annual Utilization</SelectItem>
                  <SelectItem value="sick_analysis">Sick Leave Analysis</SelectItem>
                  <SelectItem value="absenteeism">Absenteeism Report</SelectItem>
                  <SelectItem value="liability">Leave Liability Report</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="date-from">From</Label>
              <Input
                type="date"
                id="date-from"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="date-to">To</Label>
              <Input
                type="date"
                id="date-to"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  type="text"
                  placeholder="Search reports..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            {departments.length > 0 && (
              <div>
                <Label htmlFor="department">Department</Label>
                <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All departments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept} value={dept}>
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {employees.length > 0 && (
              <div>
                <Label htmlFor="employee">Employee</Label>
                <Select value={employeeFilter} onValueChange={setEmployeeFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All employees" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Employees</SelectItem>
                    {employees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.full_name || emp.name || emp.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className="border-l-4 border-l-primary">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Requests</p>
                    <p className="text-2xl font-bold">{filteredRequests.length}</p>
                  </div>
                  <Users className="h-8 w-8 text-primary/60" />
                </div>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-success">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Approved</p>
                    <p className="text-2xl font-bold text-success">{approvedCount}</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-success/60" />
                </div>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-destructive">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Rejected</p>
                    <p className="text-2xl font-bold text-destructive">{rejectedCount}</p>
                  </div>
                  <AlertTriangle className="h-8 w-8 text-destructive/60" />
                </div>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-info">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Days</p>
                    <p className="text-2xl font-bold text-info">{totalDays}</p>
                  </div>
                  <Calendar className="h-8 w-8 text-info/60" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="overflow-x-auto border border-border/60 rounded-lg">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead>Employee</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>End Date</TableHead>
                  <TableHead>Days</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRequests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                        <Bell className="h-12 w-12 mb-2 opacity-50" />
                        <p>No leave records found for the selected filters.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRequests.map((req) => (
                    <TableRow key={req.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-medium">{req.employee_name}</TableCell>
                      <TableCell>{req.department}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{req.type}</Badge>
                      </TableCell>
                      <TableCell>{format(new Date(req.start_date), "MMM dd, yyyy")}</TableCell>
                      <TableCell>{format(new Date(req.end_date), "MMM dd, yyyy")}</TableCell>
                      <TableCell>{calculateDays(req.start_date, req.end_date)}</TableCell>
                      <TableCell>
                        <Badge
                          className={
                            req.status === "approved"
                              ? "bg-success/20 text-success"
                              : req.status === "pending"
                                ? "bg-warning/20 text-warning"
                                : "bg-destructive/20 text-destructive"
                          }
                        >
                          {req.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">{req.reason || "-"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          </CardContent>
        </Card>
      </div>
    );
  }

const LeaveReports = () => (
  <ProtectedRoute allowedRoles={["super_admin", "admin", "manager"]}>
    <PageBackground variant="reports">
      <div className="container mx-auto p-4 sm:p-6">
        <LeaveReportsContent />
      </div>
    </PageBackground>
  </ProtectedRoute>
);

export default LeaveReports;
