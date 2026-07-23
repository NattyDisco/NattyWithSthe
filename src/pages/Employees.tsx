import { useMemo, useState } from "react";
import {
  Card, CardContent, CardHeader, CardTitle
} from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useEmployees } from "@/context/EmployeeContext";
import type { Employee } from "@/context/EmployeeContext";
import { useSystemSettings } from "@/context/SystemSettingsContext";
import { Label } from "@/components/ui/label";
import { useBranches } from "@/hooks/useBranches";

interface Form {
  name: string;
  department: string;
  position: string;
  email: string;
  phone: string;
  joinDate: string;
  salary: string;
  employeeId: string;
  status: string;
  photo_url: string;
  branch_id: string;
}

const emptyForm: Form = {
  name: "",
  department: "",
  position: "",
  email: "",
  phone: "",
  joinDate: "",
  salary: "",
  employeeId: "",
  status: "active",
  photo_url: "",
  branch_id: "",
};

const Employees = () => {
  const { formatCurrency } = useSystemSettings();
  const { employees, companyId, addEmployee, updateEmployee, deleteEmployee, loading } = useEmployees();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const { branches, addBranch, deleteBranch, activeBranchId, setActiveBranchId } = useBranches(companyId);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (emp: Employee) => {
    setEditing(emp);
    setForm({
      name: emp.name,
      department: emp.department,
      position: emp.position,
      email: emp.email ?? "",
      phone: emp.phone,
      joinDate: emp.joinDate,
      salary: String(emp.salary),
      employeeId: emp.employee_id ?? "",
      status: emp.status ?? "active",
      photo_url: emp.photo_url ?? "",
      branch_id: emp.branch_id ?? "",
    });
    setOpen(true);
  };

  const handleChange = (key: keyof Form, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    if (!form.name || !form.department || !form.position || !form.phone || !form.joinDate) {
      toast.error("Please fill in all required employee fields.");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        name: form.name,
        department: form.department,
        position: form.position,
        email: form.email || null,
        phone: form.phone,
        joinDate: form.joinDate,
        salary: Number(form.salary) || 0,
        employee_id: form.employeeId || null,
        status: form.status || "active",
        photo_url: form.photo_url || null,
        branch_id: form.branch_id || null,
      };

      if (editing) {
        await updateEmployee({ id: editing.id, ...payload });
        toast.success("Employee updated successfully.");
      } else {
        // Prevent duplicate employee_id
        if (payload.employee_id) {
          const { data: dup } = await supabase
            .from('employees')
            .select('id')
            .eq('company_id', companyId || '')
            .eq('employee_id', payload.employee_id)
            .maybeSingle();
          if (dup) {
            toast.error("That Employee ID is already in use.");
            setSubmitting(false);
            return;
          }
        }

        await addEmployee(payload);
        toast.success("Employee added successfully.");
      }

      setOpen(false);
      setForm(emptyForm);
      setEditing(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to save employee.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteEmployee(id);
      toast.success("Employee deleted successfully.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to delete employee.";
      toast.error(message);
    }
  };

  return (
    <div className="space-y-6">

      <div className="flex justify-between">
        <h1 className="text-2xl font-bold">Employees</h1>

        <Button onClick={openAdd}>
          <Plus className="w-4 h-4 mr-2" />
          Add Employee
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Employees</CardTitle>
        </CardHeader>

        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading employees...</p>
          ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Position</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Salary</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {employees.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    No employees found yet.
                  </TableCell>
                </TableRow>
              )}
              {employees.map(emp => (
                <TableRow key={emp.id}>
                  <TableCell>{emp.name}</TableCell>
                  <TableCell>{emp.department}</TableCell>
                  <TableCell>{emp.position}</TableCell>
                  <TableCell>{emp.email}</TableCell>
                  <TableCell>{formatCurrency(emp.salary)}</TableCell>

                  <TableCell className="space-x-2">
                    <Button size="sm" onClick={() => openEdit(emp)}>
                      <Pencil className="w-4 h-4" />
                    </Button>

                    <Button size="sm" variant="destructive" onClick={() => handleDelete(emp.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Employee" : "Add Employee"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <Input
              placeholder="Full Name"
              value={form.name}
              onChange={e => handleChange("name", e.target.value)}
            />
            <Input
              placeholder="Employee ID (e.g. EMP-1234, optional)"
              value={form.employeeId}
              onChange={e => handleChange("employeeId", e.target.value)}
            />
            <Input
              placeholder="Department"
              value={form.department}
              onChange={e => handleChange("department", e.target.value)}
            />
            <Input
              placeholder="Position"
              value={form.position}
              onChange={e => handleChange("position", e.target.value)}
            />
            <Input
              placeholder="Phone Number"
              value={form.phone}
              onChange={e => handleChange("phone", e.target.value)}
            />
            <Input
              type="date"
              value={form.joinDate}
              onChange={e => handleChange("joinDate", e.target.value)}
            />
            <Input
              type="number"
              placeholder="Salary"
              value={form.salary}
              onChange={e => handleChange("salary", e.target.value)}
            />
            <Input
              placeholder="Email (optional)"
              type="email"
              value={form.email}
              onChange={e => handleChange("email", e.target.value)}
            />
            <Input
              placeholder="Profile Photo URL (optional)"
              value={form.photo_url}
              onChange={e => handleChange("photo_url", e.target.value)}
            />

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Status</Label>
                <select
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={form.status}
                  onChange={e => handleChange("status", e.target.value)}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="on_leave">On Leave</option>
                  <option value="terminated">Terminated</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Branch</Label>
                <select
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={form.branch_id}
                  onChange={e => handleChange("branch_id", e.target.value)}
                >
                  <option value="">— None —</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <Button className="w-full" onClick={handleSubmit} disabled={submitting}>
              {editing ? "Update" : "Add"} Employee
            </Button>
            <p className="text-xs text-center text-muted-foreground">
              Employees sign in with Employee ID / Name + Phone. No password or auth account is created.
            </p>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default Employees;