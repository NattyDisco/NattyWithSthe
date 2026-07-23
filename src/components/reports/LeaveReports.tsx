import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { CalendarOff, CheckCircle, Clock, XCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { useEmployees } from "@/context/EmployeeContext";

interface LeaveRequest {
  id: string;
  employee_name: string;
  type: string;
  start_date: string;
  end_date: string;
  status: string;
  reason: string | null;
}

const COLORS = ["hsl(var(--warning))", "hsl(var(--success))", "hsl(var(--destructive))", "hsl(var(--info))"];

const LeaveReports = () => {
  const { companyId } = useEmployees();
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from('leave_requests').select('*').eq('company_id', companyId || '').order('created_at', { ascending: false });
      if (data) setLeaves(data);
      setLoading(false);
    };
    fetch();
  }, [companyId]);

  const pending = leaves.filter(l => l.status === 'pending').length;
  const approved = leaves.filter(l => l.status === 'approved').length;
  const rejected = leaves.filter(l => l.status === 'rejected').length;

  const statusData = [
    { name: "Pending", value: pending },
    { name: "Approved", value: approved },
    { name: "Rejected", value: rejected },
  ].filter(d => d.value > 0);

  const typeData = Object.entries(leaves.reduce((acc, l) => { acc[l.type] = (acc[l.type] || 0) + 1; return acc; }, {} as Record<string, number>))
    .map(([name, count]) => ({ name, count }));

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: "text-warning border-warning/30",
      approved: "text-success border-success/30",
      rejected: "text-destructive border-destructive/30",
    };
    return styles[status] || "";
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Total Requests", value: leaves.length, icon: CalendarOff, color: "text-foreground" },
          { label: "Pending", value: pending, icon: Clock, color: "text-warning" },
          { label: "Approved", value: approved, icon: CheckCircle, color: "text-success" },
          { label: "Rejected", value: rejected, icon: XCircle, color: "text-destructive" },
        ].map(s => (
          <Card key={s.label}>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm text-muted-foreground">{s.label}</CardTitle>
              <s.icon className={cn("h-5 w-5", s.color)} />
            </CardHeader>
            <CardContent>
              <div className={cn("text-2xl font-bold", s.color)}>{s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {statusData.length > 0 && (
          <Card>
            <CardHeader><CardTitle>Leave by Status</CardTitle></CardHeader>
            <CardContent className="flex justify-center">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {statusData.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {typeData.length > 0 && (
          <Card>
            <CardHeader><CardTitle>Leave by Type</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={typeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {leaves.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Recent Leave Requests</CardTitle></CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>From</TableHead>
                    <TableHead>To</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaves.slice(0, 20).map(l => (
                    <TableRow key={l.id}>
                      <TableCell className="font-medium">{l.employee_name}</TableCell>
                      <TableCell className="capitalize">{l.type}</TableCell>
                      <TableCell>{format(new Date(l.start_date), "dd MMM yyyy")}</TableCell>
                      <TableCell>{format(new Date(l.end_date), "dd MMM yyyy")}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={statusBadge(l.status)}>{l.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {leaves.length === 0 && (
        <Card><CardContent className="py-8 text-center text-muted-foreground">No leave requests found.</CardContent></Card>
      )}
    </div>
  );
};

export default LeaveReports;
