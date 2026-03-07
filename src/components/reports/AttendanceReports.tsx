import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useEmployees } from "@/context/EmployeeContext";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { CalendarCheck, CalendarX, Clock, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface AttendanceSummary {
  employee_id: string;
  employee_name: string;
  days_present: number;
  days_absent: number;
  days_leave: number;
  days_holiday: number;
  days_half_day: number;
  total_records: number;
}

const AttendanceReports = () => {
  const { employees } = useEmployees();
  const [summaries, setSummaries] = useState<AttendanceSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummaries = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('attendance_summary')
        .select('*')
        .eq('user_id', user.id);

      if (!error && data) {
        setSummaries(data.map(d => ({
          employee_id: d.employee_id ?? '',
          employee_name: d.employee_name ?? '',
          days_present: Number(d.days_present ?? 0),
          days_absent: Number(d.days_absent ?? 0),
          days_leave: Number(d.days_leave ?? 0),
          days_holiday: Number(d.days_holiday ?? 0),
          days_half_day: Number(d.days_half_day ?? 0),
          total_records: Number(d.total_records ?? 0),
        })));
      }
      setLoading(false);
    };
    fetchSummaries();
  }, []);

  const totalPresent = summaries.reduce((s, d) => s + d.days_present, 0);
  const totalAbsent = summaries.reduce((s, d) => s + d.days_absent, 0);
  const totalLeave = summaries.reduce((s, d) => s + d.days_leave, 0);
  const totalRecords = summaries.reduce((s, d) => s + d.total_records, 0);

  const chartData = summaries.map(s => ({
    name: s.employee_name?.split(' ')[0] || 'Unknown',
    Present: s.days_present,
    Absent: s.days_absent,
    Leave: s.days_leave,
  }));

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Total Records", value: totalRecords, icon: Clock, color: "text-foreground" },
          { label: "Days Present", value: totalPresent, icon: CalendarCheck, color: "text-success" },
          { label: "Days Absent", value: totalAbsent, icon: CalendarX, color: "text-destructive" },
          { label: "Days on Leave", value: totalLeave, icon: Clock, color: "text-warning" },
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

      {chartData.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Attendance by Employee</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="Present" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Absent" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Leave" fill="hsl(var(--warning))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {summaries.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Attendance Summary Table</CardTitle></CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead className="text-center">Present</TableHead>
                    <TableHead className="text-center">Absent</TableHead>
                    <TableHead className="text-center">Leave</TableHead>
                    <TableHead className="text-center">Holiday</TableHead>
                    <TableHead className="text-center">Half Day</TableHead>
                    <TableHead className="text-center">Rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {summaries.map(s => {
                    const rate = s.total_records > 0 ? Math.round((s.days_present / s.total_records) * 100) : 0;
                    return (
                      <TableRow key={s.employee_id}>
                        <TableCell className="font-medium">{s.employee_name}</TableCell>
                        <TableCell className="text-center text-success font-semibold">{s.days_present}</TableCell>
                        <TableCell className="text-center text-destructive font-semibold">{s.days_absent}</TableCell>
                        <TableCell className="text-center text-warning font-semibold">{s.days_leave}</TableCell>
                        <TableCell className="text-center font-semibold">{s.days_holiday}</TableCell>
                        <TableCell className="text-center font-semibold">{s.days_half_day}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className={cn(
                            rate >= 80 ? "text-success border-success/30" :
                            rate >= 50 ? "text-warning border-warning/30" :
                            "text-destructive border-destructive/30"
                          )}>{rate}%</Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {summaries.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No attendance records found. Start marking attendance to see reports here.
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AttendanceReports;
