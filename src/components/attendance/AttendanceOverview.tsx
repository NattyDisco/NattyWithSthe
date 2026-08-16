import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useEmployees } from "@/context/EmployeeContext";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Users, UserCheck, UserX, Clock, Loader2 } from "lucide-react";

interface EmployeeTodayStatus {
  id: string;
  name: string;
  department: string;
  status: string | null;
}

const AttendanceOverview = () => {
  const { employees } = useEmployees();
  const [todayStatuses, setTodayStatuses] = useState<EmployeeTodayStatus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadToday = async () => {
      setLoading(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const today = new Date().toISOString().split('T')[0];
        const { data } = await supabase
          .from('attendance')
          .select('employee_id, status')
          .eq('user_id', user.id)
          .eq('date', today);

        const statusMap = new Map(data?.map(r => [r.employee_id, r.status]) || []);
        setTodayStatuses(employees.map(emp => ({
          id: emp.id,
          name: emp.name,
          department: emp.department,
          status: statusMap.get(emp.id) || null,
        })));
      } catch {
        setTodayStatuses(employees.map(emp => ({
          id: emp.id, name: emp.name, department: emp.department, status: null,
        })));
      } finally {
        setLoading(false);
      }
    };
    loadToday();
  }, [employees]);

  const present = todayStatuses.filter(e => e.status === 'P').length;
  const absent = todayStatuses.filter(e => e.status === 'A').length;
  const onLeave = todayStatuses.filter(e => e.status === 'L' || e.status === 'S').length;
  const unmarked = todayStatuses.filter(e => !e.status).length;

  const statusBadge = (status: string | null) => {
    if (!status) return <Badge variant="outline" className="text-muted-foreground">Unmarked</Badge>;
    const labels: Record<string, { label: string; className: string }> = {
      P: { label: 'Present', className: 'bg-success/15 text-success border-success/30' },
      A: { label: 'Absent', className: 'bg-destructive/15 text-destructive border-destructive/30' },
      S: { label: 'Sick', className: 'bg-warning/15 text-warning border-warning/30' },
      L: { label: 'Leave', className: 'bg-info/15 text-info border-info/30' },
      H: { label: 'Holiday', className: 'bg-accent/15 text-accent-foreground border-accent/30' },
    };
    const cfg = labels[status] || labels['P'];
    return <Badge variant="outline" className={cfg.className}>{cfg.label}</Badge>;
  };

  return (
    <div className="space-y-4">
      {/* Summary cards */}
      <div className="grid gap-4 md:grid-cols-4">
        {[
          { icon: Users, label: "Total Employees", value: employees.length, color: "text-foreground" },
          { icon: UserCheck, label: "Present Today", value: present, color: "text-success" },
          { icon: UserX, label: "Absent Today", value: absent, color: "text-destructive" },
          { icon: Clock, label: "On Leave/Sick", value: onLeave, color: "text-warning" },
        ].map(item => (
          <Card key={item.label}>
            <CardContent className="pt-5 pb-5">
              <div className="flex items-center gap-3">
                <div className={cn("p-2 rounded-lg bg-muted")}>
                  <item.icon className={cn("h-5 w-5", item.color)} />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{item.label}</p>
                  <p className={cn("text-2xl font-bold", item.color)}>{item.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Today's status table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Today's Attendance
            {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            {unmarked > 0 && !loading && (
              <Badge variant="outline" className="text-warning border-warning/30 ml-2">
                {unmarked} unmarked
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Employee</TableHead>
                  <TableHead className="whitespace-nowrap">Department</TableHead>
                  <TableHead className="text-center whitespace-nowrap">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {todayStatuses.map(emp => (
                  <TableRow key={emp.id}>
                    <TableCell className="font-medium whitespace-nowrap">{emp.name}</TableCell>
                    <TableCell className="text-muted-foreground whitespace-nowrap">{emp.department}</TableCell>
                    <TableCell className="text-center whitespace-nowrap">{statusBadge(emp.status)}</TableCell>
                  </TableRow>
                ))}
                {todayStatuses.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                      No employees found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AttendanceOverview;
