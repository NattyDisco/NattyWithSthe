import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useEmployees } from "@/context/EmployeeContext";
import { Employee } from "@/data/mockData";
import { Plus, Pencil, Trash2 } from "lucide-react";

const emptyForm = { name: '', department: '', position: '', email: '', phone: '', joinDate: '', salary: 0 };

const Employees = () => {
  const { employees, addEmployee, updateEmployee, deleteEmployee } = useEmployees();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState(emptyForm);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setOpen(true); };
  const openEdit = (emp: Employee) => {
    setEditing(emp);
    setForm({ name: emp.name, department: emp.department, position: emp.position, email: emp.email, phone: emp.phone, joinDate: emp.joinDate, salary: emp.salary });
    setOpen(true);
  };

  const handleSubmit = () => {
    if (!form.name || !form.email) return;
    if (editing) {
      updateEmployee({ ...editing, ...form });
    } else {
      addEmployee(form);
    }
    setOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this employee?')) deleteEmployee(id);
  };

  const Field = ({ label, field, type = 'text' }: { label: string; field: keyof typeof form; type?: string }) => (
    <div className="space-y-1">
      <Label>{label}</Label>
      <Input type={type} value={form[field]} onChange={e => setForm(prev => ({ ...prev, [field]: type === 'number' ? Number(e.target.value) : e.target.value }))} />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Employees</h1>
          <p className="text-muted-foreground">Manage your team members.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAdd}><Plus className="h-4 w-4 mr-2" />Add Employee</Button>
          </DialogTrigger>
          <DialogContent className="max-h-[85dvh] overflow-y-auto" onOpenAutoFocus={(e) => e.preventDefault()}>
            <DialogHeader>
              <DialogTitle>{editing ? 'Edit Employee' : 'Add Employee'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-3 py-4">
              <Field label="Full Name" field="name" />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Department" field="department" />
                <Field label="Position" field="position" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Email" field="email" type="email" />
                <Field label="Phone" field="phone" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Join Date" field="joinDate" type="date" />
                <Field label="Salary" field="salary" type="number" />
              </div>
            </div>
            <Button onClick={handleSubmit} className="w-full">{editing ? 'Update' : 'Add'} Employee</Button>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Position</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Salary</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.map(emp => (
                <TableRow key={emp.id}>
                  <TableCell className="font-medium">{emp.name}</TableCell>
                  <TableCell>{emp.department}</TableCell>
                  <TableCell>{emp.position}</TableCell>
                  <TableCell>{emp.email}</TableCell>
                  <TableCell>${emp.salary.toLocaleString()}</TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(emp)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(emp.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Employees;
