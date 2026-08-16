import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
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
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useEmployees } from "@/context/EmployeeContext";
import type { Employee } from "@/context/EmployeeContext";
import { useSystemSettings } from "@/context/SystemSettingsContext";
import { Label } from "@/components/ui/label";
import { useBranches } from "@/hooks/useBranches";
import { PageBackground } from "@/components/PageBackground";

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
  const navigate = useNavigate();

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
    <PageBackground variant="employees">
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Employees</h1>
            <p className="text-muted-foreground mt-1">Manage your team members and their details.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Button onClick={openAdd} size="lg" className="h-10 sm:h-11">
              <Plus className="w-4 h-4 mr-2" />
              Add Employee
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle>All Employees ({employees.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="py-12 text-center text-muted-foreground">Loading employees...</div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="whitespace-nowrap">Name</TableHead>
                      <TableHead className="whitespace-nowrap">Department</TableHead>
                      <TableHead className="whitespace-nowrap">Position</TableHead>
                      <TableHead className="whitespace-nowrap">Email</TableHead>
                      <TableHead className="text-right whitespace-nowrap">Salary</TableHead>
                      <TableHead className="text-right whitespace-nowrap">Actions</TableHead>
                    </TableRow>
                  </TableHeader>

                <TableBody>
                  {employees.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-12">
                        No employees found yet.
                      </TableCell>
                    </TableRow>
                  )}
                  {employees.map(emp => (
                    <TableRow key={emp.id} className="group">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 text-primary flex items-center justify-center text-sm font-bold">
                            {emp.name.charAt(0)}
                          </div>
                          {emp.name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                          {emp.department}
                        </span>
                      </TableCell>
                      <TableCell>{emp.position}</TableCell>
                      <TableCell className="text-muted-foreground">{emp.email}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(emp.salary)}</TableCell>

                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button size="sm" variant="ghost" onClick={() => openEdit(emp)} className="h-8 w-8 p-0">
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(emp.id)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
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

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl">
                {editing ? "Edit Employee" : "Add Employee"}
              </DialogTitle>
              <DialogDescription>
                {editing ? "Update employee information below." : "Add a new employee to the system."}
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto min-h-0">
              <div className="grid gap-4 py-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { label: "Full Name", key: "name", placeholder: "John Doe", sm: true },
                    { label: "Employee ID (optional)", key: "employeeId", placeholder: "EMP-1234", sm: true },
                    { label: "Department", key: "department", placeholder: "Engineering", sm: true },
                    { label: "Position", key: "position", placeholder: "Software Engineer", sm: true },
                    { label: "Phone Number", key: "phone", placeholder: "+266 5XXX XXXX", sm: true },
                    { label: "Email (optional)", key: "email", type: "email", placeholder: "john@company.com", sm: true },
                    { label: "Profile Photo URL (optional)", key: "photo_url", placeholder: "https://...", sm: true },
                  ].map((field) => (
                    <div key={field.key} className="space-y-1.5">
                      <Label className="text-sm font-medium">{field.label}</Label>
                      <Input
                        type={field.type || "text"}
                        placeholder={field.placeholder}
                        value={form[field.key as keyof Form]}
                        onChange={e => handleChange(field.key as keyof Form, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Join Date</Label>
                    <Input
                      type="date"
                      value={form.joinDate}
                      onChange={e => handleChange("joinDate", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Salary</Label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={form.salary}
                      onChange={e => handleChange("salary", e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Status</Label>
                    <select
                      className="w-full rounded-xl border-2 border-input bg-background px-4 py-2.5 text-sm focus:border-primary/50 focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-all"
                      value={form.status}
                      onChange={e => handleChange("status", e.target.value)}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="on_leave">On Leave</option>
                      <option value="terminated">Terminated</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Branch</Label>
                    <select
                      className="w-full rounded-xl border-2 border-input bg-background px-4 py-2.5 text-sm focus:border-primary/50 focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-all"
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

                <p className="text-xs text-center text-muted-foreground">
                  Employees sign in with Employee ID / Name + Phone. No password or auth account is created.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)} className="h-10">Cancel</Button>
              <Button className="w-full sm:w-auto h-11" onClick={handleSubmit} disabled={submitting}>
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Saving...
                  </span>
                ) : (
                  <>{editing ? "Update" : "Add"} Employee</>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

      </div>
    </PageBackground>
  );
};

export default Employees;
