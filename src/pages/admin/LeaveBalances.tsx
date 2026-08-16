import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowLeft, Search, RefreshCw, Edit3, Scale, AlertTriangle, Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useCompany } from "@/context/CompanyContext";
import { PageBackground } from "@/components/PageBackground";
import { EmployeeSearchSelect } from "@/components/EmployeeSearchSelect";
import { notifyLeaveEvent } from "@/lib/notifications/leaveNotifications";

type BalanceRow = Database["public"]["Tables"]["employee_leave_balances"]["Row"];
type LeaveTypeRow = Database["public"]["Tables"]["leave_types"]["Row"];
type EmployeeRow = Database["public"]["Tables"]["employees"]["Row"];

interface BalanceEdit {
  id: string;
  entitlement_days: number;
  used_days: number;
  carried_forward_days: number;
  accrued_days: number | null;
  adjusted_days: number;
  current_balance: number;
}

const LeaveBalances = () => {
  const { company } = useCompany();
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [balances, setBalances] = useState<BalanceRow[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRow | null>(null);
  const [editingBalance, setEditingBalance] = useState<BalanceEdit | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [recalculating, setRecalculating] = useState(false);

  const companyId = company?.id;

  const fetchEmployees = async () => {
    if (!companyId) return;
    const { data, error } = await supabase
      .from("employees")
      .select("*")
      .eq("company_id", companyId)
      .order("name", { ascending: true });
    if (error) {
      toast.error("Failed to load employees");
    } else {
      setEmployees(data || []);
    }
  };

  const fetchLeaveTypes = async () => {
    if (!companyId) return;
    const { data } = await supabase.from("leave_types").select("*").eq("company_id", companyId).eq("is_active", true).order("display_order", { ascending: true });
    setLeaveTypes(data || []);
  };

  const fetchBalances = async (employeeId: string) => {
    setLoading(true);
    const { data, error } = await supabase
      .from("employee_leave_balances")
      .select("*")
      .eq("company_id", companyId || "")
      .eq("employee_id", employeeId)
      .order("leave_type_id", { ascending: true });
    if (error) {
      toast.error("Failed to load balances");
    } else {
      setBalances(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchEmployees();
    fetchLeaveTypes();
  }, [companyId]);

  const selectEmployee = (empId: string) => {
    const emp = employees.find(e => e.id === empId);
    if (emp) {
      setSelectedEmployee(emp);
      fetchBalances(emp.id);
    } else {
      setSelectedEmployee(null);
    }
  };

  const getLeaveTypeName = (id: string) => leaveTypes.find(lt => lt.id === id)?.name || "Unknown";

  const openEditBalance = (b: BalanceRow) => {
    setEditingBalance({
      id: b.id,
      entitlement_days: b.entitlement_days,
      used_days: b.used_days,
      carried_forward_days: b.carried_forward_days,
      accrued_days: b.accrued_days,
      adjusted_days: b.adjusted_days,
      current_balance: b.current_balance,
    });
  };

  const saveBalanceEdit = async () => {
    if (!editingBalance || !selectedEmployee) return;
    setSubmitting(true);
    const oldBalance = balances.find(b => b.id === editingBalance.id);
    if (!oldBalance) {
      setSubmitting(false);
      return;
    }

    const newCurrentBalance = editingBalance.entitlement_days + editingBalance.carried_forward_days + (editingBalance.accrued_days || 0) + editingBalance.adjusted_days - editingBalance.used_days;

    const { error } = await supabase
      .from("employee_leave_balances")
      .update({
        entitlement_days: editingBalance.entitlement_days,
        used_days: editingBalance.used_days,
        carried_forward_days: editingBalance.carried_forward_days,
        accrued_days: editingBalance.accrued_days,
        adjusted_days: editingBalance.adjusted_days,
        current_balance: newCurrentBalance,
      })
      .eq("id", editingBalance.id);

    if (error) {
      toast.error("Failed to update balance");
      setSubmitting(false);
      return;
    }

    await supabase.from("leave_audit_logs").insert({
      company_id: companyId || "",
      action: "balance_updated",
      leave_request_id: null,
      employee_id: selectedEmployee.id,
      old_value: {
        entitlement_days: oldBalance.entitlement_days,
        used_days: oldBalance.used_days,
        carried_forward_days: oldBalance.carried_forward_days,
        accrued_days: oldBalance.accrued_days,
        adjusted_days: oldBalance.adjusted_days,
        current_balance: oldBalance.current_balance,
      },
      new_value: {
        entitlement_days: editingBalance.entitlement_days,
        used_days: editingBalance.used_days,
        carried_forward_days: editingBalance.carried_forward_days,
        accrued_days: editingBalance.accrued_days,
        adjusted_days: editingBalance.adjusted_days,
        current_balance: newCurrentBalance,
      },
      user_id: (await supabase.auth.getUser()).data.user?.id || null,
    });

    toast.success("Balance updated with audit trail.");
    await notifyLeaveEvent({
      companyId: companyId || "",
      type: "leave_balance_low",
      employeeId: selectedEmployee.id,
      employeeName: selectedEmployee.name,
      metadata: { balance_id: editingBalance.id, new_balance: newCurrentBalance },
    });
    setEditingBalance(null);
    fetchBalances(selectedEmployee.id);
    setSubmitting(false);
  };

  const bulkRecalculate = async () => {
    if (!companyId) return;
    setRecalculating(true);
    try {
      const { data: allBalances, error: fetchError } = await supabase
        .from("employee_leave_balances")
        .select("*")
        .eq("company_id", companyId);
      if (fetchError) throw fetchError;

      if (!allBalances || allBalances.length === 0) {
        toast.info("No balances to recalculate.");
        setRecalculating(false);
        return;
      }

      const updates = allBalances.map(b => {
        const newBalance = b.entitlement_days + b.carried_forward_days + (b.accrued_days || 0) + b.adjusted_days - b.used_days;
        return supabase
          .from("employee_leave_balances")
          .update({ current_balance: newBalance })
          .eq("id", b.id);
      });

      await Promise.all(updates);

      await supabase.from("leave_audit_logs").insert({
        company_id: companyId,
        action: "bulk_recalculate",
        leave_request_id: null,
        employee_id: null,
        old_value: null,
        new_value: { count: allBalances.length },
        user_id: (await supabase.auth.getUser()).data.user?.id || null,
      });

      toast.success(`Recalculated ${allBalances.length} balances.`);
      if (selectedEmployee) fetchBalances(selectedEmployee.id);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Failed to recalculate.";
      toast.error(msg);
    } finally {
      setRecalculating(false);
    }
  };

  return (
    <PageBackground variant="leave">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-accent to-warning bg-clip-text text-transparent">Leave Balances</h1>
            <p className="text-muted-foreground mt-1">View and manage employee leave balances with audit trail.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Button variant="outline" onClick={bulkRecalculate} disabled={recalculating}>
              <RefreshCw className={`w-4 h-4 mr-2 ${recalculating ? "animate-spin" : ""}`} />
              Recalculate All
            </Button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1 border-border/60">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Search className="h-5 w-5 text-accent" />
                Employees
              </CardTitle>
            </CardHeader>
            <CardContent>
              <EmployeeSearchSelect
                value={selectedEmployee?.id || ""}
                onValueChange={selectEmployee}
                label=""
                placeholder="Select employee"
                employees={employees}
              />
            </CardContent>
          </Card>

          <Card className="lg:col-span-2 border-border/60">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">
                {selectedEmployee ? `Balances: ${selectedEmployee.name}` : "Select an employee"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!selectedEmployee ? (
                <div className="py-12 text-center text-muted-foreground">
                  <Scale className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>Select an employee to view balances.</p>
                </div>
              ) : loading ? (
                <div className="py-12 text-center text-muted-foreground">Loading balances...</div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead className="whitespace-nowrap">Leave Type</TableHead>
                        <TableHead className="whitespace-nowrap text-right">Entitlement</TableHead>
                        <TableHead className="whitespace-nowrap text-right">Used</TableHead>
                        <TableHead className="whitespace-nowrap text-right">Pending</TableHead>
                        <TableHead className="whitespace-nowrap text-right">Carried Fwd</TableHead>
                        <TableHead className="whitespace-nowrap text-right">Current</TableHead>
                        <TableHead className="text-right whitespace-nowrap">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {balances.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center text-muted-foreground py-12">
                            No balances recorded yet.
                          </TableCell>
                        </TableRow>
                      )}
                      {balances.map(b => (
                        <TableRow key={b.id} className="hover:bg-muted/20 transition-colors">
                          <TableCell className="font-medium whitespace-nowrap">{getLeaveTypeName(b.leave_type_id)}</TableCell>
                          <TableCell className="text-right whitespace-nowrap">{b.entitlement_days}</TableCell>
                          <TableCell className="text-right whitespace-nowrap">{b.used_days}</TableCell>
                          <TableCell className="text-right whitespace-nowrap">{b.accrued_days ?? 0}</TableCell>
                          <TableCell className="text-right whitespace-nowrap">{b.carried_forward_days}</TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            <span className={`font-bold ${b.current_balance < 0 ? "text-destructive" : "text-success"}`}>
                              {b.current_balance}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button size="sm" variant="ghost" onClick={() => openEditBalance(b)} className="h-8 w-8 p-0 hover:bg-accent/10 hover:text-accent">
                              <Edit3 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Dialog open={!!editingBalance} onOpenChange={(v) => !v && setEditingBalance(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-xl">Edit Balance</DialogTitle>
              <DialogDescription>Adjust leave balance values. Changes are logged to the audit trail.</DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto min-h-0">
              {editingBalance && (
                <div className="grid gap-4 py-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/10">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-primary">Entitlement Days</Label>
                    <Input type="number" value={editingBalance.entitlement_days} onChange={e => setEditingBalance(p => p ? { ...p, entitlement_days: Number(e.target.value) } : null)} className="bg-background/80 border-primary/20 focus:border-primary" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-primary">Used Days</Label>
                    <Input type="number" value={editingBalance.used_days} onChange={e => setEditingBalance(p => p ? { ...p, used_days: Number(e.target.value) } : null)} className="bg-background/80 border-primary/20 focus:border-primary" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-info/5 to-info/10 border border-info/10">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-info">Carried Forward</Label>
                    <Input type="number" value={editingBalance.carried_forward_days} onChange={e => setEditingBalance(p => p ? { ...p, carried_forward_days: Number(e.target.value) } : null)} className="bg-background/80 border-info/20 focus:border-info" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-info">Accrued Days</Label>
                    <Input type="number" value={editingBalance.accrued_days ?? 0} onChange={e => setEditingBalance(p => p ? { ...p, accrued_days: Number(e.target.value) } : null)} className="bg-background/80 border-info/20 focus:border-info" />
                  </div>
                </div>
                <div className="space-y-1.5 p-4 rounded-xl bg-gradient-to-br from-warning/5 to-warning/10 border border-warning/10">
                  <Label className="text-sm font-medium text-warning">Adjusted Days</Label>
                  <Input type="number" value={editingBalance.adjusted_days} onChange={e => setEditingBalance(p => p ? { ...p, adjusted_days: Number(e.target.value) } : null)} className="bg-background/80 border-warning/20 focus:border-warning" />
                </div>
                <p className="text-xs text-muted-foreground">
                  Calculated balance: {editingBalance.entitlement_days + editingBalance.carried_forward_days + (editingBalance.accrued_days || 0) + editingBalance.adjusted_days - editingBalance.used_days}
                </p>
              </div>
            )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingBalance(null)}>Cancel</Button>
              <Button onClick={saveBalanceEdit} disabled={submitting} className="h-11">
                {submitting ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </PageBackground>
  );
};

export default LeaveBalances;
