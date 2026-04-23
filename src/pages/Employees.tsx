import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEmployees } from "@/context/EmployeeContext";
import { useSystemSettings } from "@/context/SystemSettingsContext";
import { Employee } from "@/data/mockData";
import { Plus, Pencil, Trash2, Search, Users, Building2, Wallet } from "lucide-react";

interface EmployeeFormValues {
  name: string;
  department: string;
  position: string;
  email: string;
  phone: string;
  joinDate: string;
  salary: string;
}

const emptyForm: EmployeeFormValues = {
  name: "",
  department: "",
  position: "",
  email: "",
  phone: "",
  joinDate: "",
  salary: "",
};

interface EmployeeFormFieldsProps {
  form: EmployeeFormValues;
  onChange: (field: keyof EmployeeFormValues, value: string) => void;
}

const EmployeeFormFields = ({ form, onChange }: EmployeeFormFieldsProps) => (
  <div className="grid gap-3 py-4">
    <div className="space-y-1">
      <Label htmlFor="emp-name">Full Name</Label>
      <Input id="emp-name" value={form.name} onChange={(e) => onChange("name", e.target.value)} />
    </div>

    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <Label htmlFor="emp-department">Department</Label>
        <Input id="emp-department" value={form.department} onChange={(e) => onChange("department", e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="emp-position">Position</Label>
        <Input id="emp-position" value={form.position} onChange={(e) => onChange("position", e.target.value)} />
      </div>
    </div>

    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <Label htmlFor="emp-email">Email</Label>
        <Input id="emp-email" type="email" value={form.email} onChange={(e) => onChange("email", e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="emp-phone">Phone</Label>
        <Input id="emp-phone" value={form.phone} onChange={(e) => onChange("phone", e.target.value)} />
      </div>
    </div>

    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <Label htmlFor="emp-join-date">Join Date</Label>
        <Input id="emp-join-date" type="date" value={form.joinDate} onChange={(e) => onChange("joinDate", e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="emp-salary">Salary</Label>
        <Input id="emp-salary" type="number" min="0" value={form.salary} onChange={(e) => onChange("salary", e.target.value)} />
      </div>
    </div>
  </div>
);

const Employees = () => {
  const { employees, addEmployee, updateEmployee, deleteEmployee } = useEmployees();
  const { formatCurrency } = useSystemSettings();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeFormValues>(emptyForm);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");

  const departments = useMemo(
    () => [...new Set(employees.map((emp) => emp.department).filter(Boolean))].sort(),
    [employees],
  );

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const matchesSearch =
        !search.trim() ||
        [emp.name, emp.email, emp.position, emp.phone]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase());
      const matchesDepartment = departmentFilter === "all" || emp.department === departmentFilter;

      return matchesSearch && matchesDepartment;
    });
  }, [employees, search, departmentFilter]);

  const totalPayroll = useMemo(() => employees.reduce((sum, emp) => sum + emp.salary, 0), [employees]);
  const averageSalary = useMemo(
    () => (employees.length ? totalPayroll / employees.length : 0),
    [employees.length, totalPayroll],
  );

  const resetForm = () => {
    setEditing(null);
    setForm(emptyForm);
  };

  const openAdd = () => {
    resetForm();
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

  const handleFieldChange = (field: keyof EmployeeFormValues, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    if (!form.name.trim() || !form.email.trim()) return;

    const salary = Number(form.salary) || 0;
    const employeePayload = {
      name: form.name.trim(),
      department: form.department.trim(),
      position: form.position.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      joinDate: form.joinDate,
      salary,
    };

    if (editing) {
      updateEmployee({ ...editing, ...employeePayload });
    } else {
      addEmployee(employeePayload);
    }

    setOpen(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this employee?")) deleteEmployee(id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Employees</h1>
          <p className="text-muted-foreground">Manage your team members with quick filters and payroll insights.</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="mr-2 h-4 w-4" />
          Add Employee
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Total Employees</p>
              <p className="text-2xl font-semibold">{employees.length}</p>
            </div>
            <Users className="h-5 w-5 text-muted-foreground" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Departments</p>
              <p className="text-2xl font-semibold">{departments.length}</p>
            </div>
            <Building2 className="h-5 w-5 text-muted-foreground" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Avg Salary</p>
              <p className="text-2xl font-semibold">{formatCurrency(averageSalary, { decimals: 0 })}</p>
            </div>
            <Wallet className="h-5 w-5 text-muted-foreground" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Employee Directory</CardTitle>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-8"
                placeholder="Search by name, email, role..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder="Filter by department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((department) => (
                  <SelectItem key={department} value={department}>
                    {department}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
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
              {filteredEmployees.length > 0 ? (
                filteredEmployees.map((emp) => (
                  <TableRow key={emp.id}>
                    <TableCell className="font-medium">{emp.name}</TableCell>
                    <TableCell>{emp.department || "—"}</TableCell>
                    <TableCell>{emp.position || "—"}</TableCell>
                    <TableCell>{emp.email}</TableCell>
                    <TableCell>{formatCurrency(emp.salary, { decimals: 0 })}</TableCell>
                    <TableCell className="space-x-1 text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(emp)} aria-label={`Edit ${emp.name}`}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(emp.id)}
                        aria-label={`Delete ${emp.name}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    No employees found for the selected filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <div className="border-t px-4 py-3 text-sm text-muted-foreground">
            Showing {filteredEmployees.length} of {employees.length} employees • Total Payroll: {formatCurrency(totalPayroll, { decimals: 0 })}
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) resetForm();
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Employee" : "Add Employee"}</DialogTitle>
          </DialogHeader>
          <EmployeeFormFields form={form} onChange={handleFieldChange} />
          <Button onClick={handleSubmit} className="w-full" disabled={!form.name.trim() || !form.email.trim()}>
            {editing ? "Update" : "Add"} Employee
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Employees;
