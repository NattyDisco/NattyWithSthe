import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useEmployees } from "@/context/EmployeeContext";
import { toast } from "sonner";
import { LogIn, LogOut, Clock } from "lucide-react";

interface Row {
  id: string;
  employee_id: string;
  date: string;
  check_in: string | null;
  check_out: string | null;
  hours_worked: number | null;
  status: string;
}

const today = () => new Date().toISOString().slice(0, 10);

const CheckInOut = () => {
  const { employees, companyId } = useEmployees();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("attendance")
      .select("id,employee_id,date,check_in,check_out,hours_worked,status")
      .eq("date", today())
      .eq("company_id", companyId || "");
    if (error) {
      toast.error(error.message);
      setRows([]);
    } else {
      setRows((data ?? []) as any);
    }
    setLoading(false);
  };

  useEffect(() => { refresh(); }, []);

  const recordFor = (empId: string) => rows.find((r) => r.employee_id === empId);

  const checkIn = async (empId: string) => {
    const { data: u, error: userError } = await supabase.auth.getUser();
    if (userError || !u.user) {
      toast.error("You must be signed in to record attendance.");
      return;
    }
    const existing = recordFor(empId);
    const now = new Date().toISOString();
    if (existing) {
      const { error } = await supabase.from("attendance").update({ check_in: now, status: "P" }).eq("id", existing.id);
      if (error) {
        toast.error(error.message);
        return;
      }
    } else {
      const { error } = await supabase.from("attendance").insert({
        company_id: companyId, user_id: u.user.id, employee_id: empId, date: today(), check_in: now, status: "P",
      });
      if (error) {
        toast.error(error.message);
        return;
      }
    }
    toast.success("Checked in");
    refresh();
  };

  const checkOut = async (empId: string) => {
    const existing = recordFor(empId);
    if (!existing || !existing.check_in) return toast.error("Must check in first");
    const now = new Date();
    const inT = new Date(existing.check_in);
    const hours = Math.round(((now.getTime() - inT.getTime()) / 36e5) * 100) / 100;
    const { error } = await supabase.from("attendance").update({
      check_out: now.toISOString(), hours_worked: hours,
    }).eq("id", existing.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Checked out (${hours}h)`);
    refresh();
  };

  const fmtTime = (iso: string | null) => iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Clock className="h-5 w-5" />Today's Check-In / Check-Out</CardTitle>
        <CardDescription>{new Date().toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="whitespace-nowrap">Employee</TableHead>
                <TableHead className="whitespace-nowrap">Department</TableHead>
                <TableHead className="whitespace-nowrap">Check-In</TableHead>
                <TableHead className="whitespace-nowrap">Check-Out</TableHead>
                <TableHead className="whitespace-nowrap">Hours</TableHead>
                <TableHead className="whitespace-nowrap">Status</TableHead>
                <TableHead className="text-right whitespace-nowrap">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.map((emp) => {
                const r = recordFor(emp.id);
                return (
                  <TableRow key={emp.id}>
                    <TableCell className="font-medium whitespace-nowrap">{emp.name}</TableCell>
                    <TableCell><Badge variant="secondary">{emp.department}</Badge></TableCell>
                    <TableCell className="whitespace-nowrap">{fmtTime(r?.check_in ?? null)}</TableCell>
                    <TableCell className="whitespace-nowrap">{fmtTime(r?.check_out ?? null)}</TableCell>
                    <TableCell className="whitespace-nowrap">{r?.hours_worked ?? "—"}</TableCell>
                    <TableCell>
                      {r?.check_out ? <Badge>Done</Badge> : r?.check_in ? <Badge variant="secondary">In</Badge> : <Badge variant="outline">—</Badge>}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => checkIn(emp.id)} disabled={!!r?.check_in && !r.check_out} className="h-8 text-xs">
                          <LogIn className="h-3 w-3 mr-1" />In
                        </Button>
                        <Button size="sm" onClick={() => checkOut(emp.id)} disabled={!r?.check_in || !!r?.check_out} className="h-8 text-xs">
                          <LogOut className="h-3 w-3 mr-1" />Out
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {employees.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-6">No employees yet.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        {loading && <p className="text-xs text-muted-foreground text-center py-2">Loading...</p>}
      </CardContent>
    </Card>
  );
};

export default CheckInOut;
