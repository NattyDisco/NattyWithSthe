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
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useEmployees } from "@/context/EmployeeContext";
import type { Employee } from "@/data/mockData";
import { useSystemSettings } from "@/context/SystemSettingsContext";

interface Form {
  name: string;
  department: string;
  position: string;
  email: string;
  phone: string;
  joinDate: string;
  salary: string;
}

const emptyForm: Form = {
  name: "",
  department: "",
  position: "",
  email: "",
  phone: "",
  joinDate: "",
  salary: "",
};

const Employees = () => {
  const { formatCurrency } = useSystemSettings();
  const { employees, addEmployee, updateEmployee, deleteEmployee, loading } = useEmployees();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [submitting, setSubmitting] = useState(false);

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
      email: emp.email,
      phone: emp.phone,
      joinDate: emp.joinDate,
      salary: String(emp.salary),
    });
    setOpen(true);
  };

  const handleChange = (key: keyof Form, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    if (!form.name || !form.department || !form.position || !form.email || !form.phone || !form.joinDate) {
      toast.error("Please fill in all employee fields.");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        name: form.name,
        department: form.department,
        position: form.position,
        email: form.email,
        phone: form.phone,
        joinDate: form.joinDate,
        salary: Number(form.salary) || 0,
      };

      if (editing) {
        await updateEmployee({
          id: editing.id,
          ...payload,
        });
        toast.success("Employee updated successfully.");
      } else {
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

  const total = useMemo(
    () => employees.reduce((a, b) => a + b.salary, 0),
    [employees]
  );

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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Employee" : "Add Employee"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-2">
            <Input placeholder="Name" value={form.name} onChange={e => handleChange("name", e.target.value)} />
            <Input placeholder="Department" value={form.department} onChange={e => handleChange("department", e.target.value)} />
            <Input placeholder="Position" value={form.position} onChange={e => handleChange("position", e.target.value)} />
            <Input placeholder="Email" value={form.email} onChange={e => handleChange("email", e.target.value)} />
            <Input placeholder="Phone" value={form.phone} onChange={e => handleChange("phone", e.target.value)} />
            <Input type="date" value={form.joinDate} onChange={e => handleChange("joinDate", e.target.value)} />
            <Input type="number" value={form.salary} onChange={e => handleChange("salary", e.target.value)} />

            <Button className="w-full" onClick={handleSubmit} disabled={submitting}>
              {editing ? "Update" : "Add"} Employee
            </Button>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default Employees;
