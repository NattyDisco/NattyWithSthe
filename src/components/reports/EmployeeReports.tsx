import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEmployees } from "@/context/EmployeeContext";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Users, DollarSign, Building, TrendingUp, FileDown, FileSpreadsheet } from "lucide-react";
import { exportToPDF, exportToExcel } from "@/lib/exporters";

const COLORS = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--warning))", "hsl(var(--info))", "hsl(var(--success))"];

const EmployeeReports = () => {
  const { employees } = useEmployees();

  const deptData = Object.entries(
    employees.reduce((acc, e) => {
      acc[e.department] = (acc[e.department] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }));

  const salaryData = Object.entries(
    employees.reduce((acc, e) => {
      acc[e.department] = (acc[e.department] || 0) + e.salary;
      return acc;
    }, {} as Record<string, number>)
  ).map(([name, total]) => ({ name, total }));

  const totalSalary = employees.reduce((s, e) => s + e.salary, 0);
  const avgSalary = employees.length > 0 ? Math.round(totalSalary / employees.length) : 0;

  const buildExport = () => ({
    title: "Employee Report",
    columns: ["Name", "Department", "Position", "Email", "Phone", "Salary"],
    rows: employees.map(e => [e.name, e.department, e.position, e.email, e.phone, e.salary]),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={() => exportToPDF(buildExport())}>
          <FileDown className="h-4 w-4 mr-1" />PDF
        </Button>
        <Button variant="outline" size="sm" onClick={() => exportToExcel(buildExport())}>
          <FileSpreadsheet className="h-4 w-4 mr-1" />Excel
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Total Employees", value: employees.length, icon: Users },
          { label: "Departments", value: deptData.length, icon: Building },
          { label: "Total Payroll", value: `M${totalSalary.toLocaleString()}`, icon: DollarSign },
          { label: "Avg. Salary", value: `M${avgSalary.toLocaleString()}`, icon: TrendingUp },
        ].map(s => (
          <Card key={s.label}>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm text-muted-foreground">{s.label}</CardTitle>
              <s.icon className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Salary by Department</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={salaryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip formatter={(value: number) => `M${value.toLocaleString()}`} />
                <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Employees by Department</CardTitle></CardHeader>
          <CardContent className="flex justify-center">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={deptData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                  {deptData.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EmployeeReports;
