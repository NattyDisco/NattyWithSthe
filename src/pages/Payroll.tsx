import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { useEmployees } from "@/context/EmployeeContext";

const Payroll = () => {
  const { employees } = useEmployees();

  const payrollData = employees.map(emp => {
    const deductions = Math.round(emp.salary * 0.12);
    const commission = Math.round(emp.salary * 0.05);
    const netPay = emp.salary - deductions;
    const totalPay = netPay + commission;
    return { ...emp, deductions, commission, netPay, totalPay };
  });

  const totals = payrollData.reduce(
    (acc, p) => ({ salary: acc.salary + p.salary, deductions: acc.deductions + p.deductions, commission: acc.commission + p.commission, netPay: acc.netPay + p.netPay, totalPay: acc.totalPay + p.totalPay }),
    { salary: 0, deductions: 0, commission: 0, netPay: 0, totalPay: 0 }
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Payroll</h1>
        <p className="text-muted-foreground">Monthly salary breakdown for all employees.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Total Salary", value: totals.salary },
          { label: "Total Deductions", value: totals.deductions },
          { label: "Total Commissions", value: totals.commission },
          { label: "Total Payable", value: totals.totalPay },
        ].map(s => (
          <Card key={s.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">{s.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${s.value.toLocaleString()}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Department</TableHead>
                <TableHead className="text-right">Salary</TableHead>
                <TableHead className="text-right">Deductions</TableHead>
                <TableHead className="text-right">Commission</TableHead>
                <TableHead className="text-right">Net Pay</TableHead>
                <TableHead className="text-right">Total Pay</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payrollData.map(p => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell>{p.department}</TableCell>
                  <TableCell className="text-right">${p.salary.toLocaleString()}</TableCell>
                  <TableCell className="text-right text-destructive">-${p.deductions.toLocaleString()}</TableCell>
                  <TableCell className="text-right text-success">+${p.commission.toLocaleString()}</TableCell>
                  <TableCell className="text-right">${p.netPay.toLocaleString()}</TableCell>
                  <TableCell className="text-right font-bold">${p.totalPay.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={2} className="font-bold">Totals</TableCell>
                <TableCell className="text-right font-bold">${totals.salary.toLocaleString()}</TableCell>
                <TableCell className="text-right font-bold text-destructive">-${totals.deductions.toLocaleString()}</TableCell>
                <TableCell className="text-right font-bold text-success">+${totals.commission.toLocaleString()}</TableCell>
                <TableCell className="text-right font-bold">${totals.netPay.toLocaleString()}</TableCell>
                <TableCell className="text-right font-bold">${totals.totalPay.toLocaleString()}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Payroll;
