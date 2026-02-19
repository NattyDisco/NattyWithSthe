import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useEmployees } from "@/context/EmployeeContext";
import { DollarSign, TrendingUp, TrendingDown, Wallet, Download } from "lucide-react";

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const Payroll = () => {
  const { employees } = useEmployees();
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth().toString());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [customDeductions, setCustomDeductions] = useState<Record<string, number>>({});
  const [customBonuses, setCustomBonuses] = useState<Record<string, number>>({});
  const [editEmp, setEditEmp] = useState<string | null>(null);
  const [editDeduction, setEditDeduction] = useState('');
  const [editBonus, setEditBonus] = useState('');

  const years = Array.from({ length: 7 }, (_, i) => (2020 + i).toString());

  const payrollData = employees.map(emp => {
    const tax = Math.round(emp.salary * 0.10);
    const insurance = Math.round(emp.salary * 0.02);
    const standardDeductions = tax + insurance;
    const custom = customDeductions[emp.id] || 0;
    const bonus = customBonuses[emp.id] || 0;
    const commission = Math.round(emp.salary * 0.05);
    const totalDeductions = standardDeductions + custom;
    const netPay = emp.salary - totalDeductions + commission + bonus;
    return { ...emp, tax, insurance, standardDeductions, custom, bonus, commission, totalDeductions, netPay };
  });

  const totals = payrollData.reduce(
    (acc, p) => ({
      salary: acc.salary + p.salary,
      deductions: acc.deductions + p.totalDeductions,
      bonus: acc.bonus + p.bonus,
      commission: acc.commission + p.commission,
      netPay: acc.netPay + p.netPay,
    }),
    { salary: 0, deductions: 0, bonus: 0, commission: 0, netPay: 0 }
  );

  const saveAdjustment = () => {
    if (editEmp) {
      setCustomDeductions(prev => ({ ...prev, [editEmp]: parseFloat(editDeduction) || 0 }));
      setCustomBonuses(prev => ({ ...prev, [editEmp]: parseFloat(editBonus) || 0 }));
      setEditEmp(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payroll Management</h1>
          <p className="text-muted-foreground">Monthly salary breakdown with deductions, tax, and bonuses.</p>
        </div>
        <div className="flex gap-2">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {months.map((m, i) => <SelectItem key={i} value={i.toString()}>{m}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-[100px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Gross Salary", value: totals.salary, icon: DollarSign, iconColor: "text-primary" },
          { label: "Total Deductions", value: totals.deductions, icon: TrendingDown, iconColor: "text-destructive" },
          { label: "Bonuses + Commissions", value: totals.bonus + totals.commission, icon: TrendingUp, iconColor: "text-success" },
          { label: "Net Payable", value: totals.netPay, icon: Wallet, iconColor: "text-info" },
        ].map(s => (
          <Card key={s.label}>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm text-muted-foreground">{s.label}</CardTitle>
              <s.icon className={`h-5 w-5 ${s.iconColor}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${s.value.toLocaleString()}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{months[parseInt(selectedMonth)]} {selectedYear} Payroll</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Dept</TableHead>
                <TableHead className="text-right">Salary</TableHead>
                <TableHead className="text-right">Tax (10%)</TableHead>
                <TableHead className="text-right">Insurance</TableHead>
                <TableHead className="text-right">Other Ded.</TableHead>
                <TableHead className="text-right">Bonus</TableHead>
                <TableHead className="text-right">Commission</TableHead>
                <TableHead className="text-right">Net Pay</TableHead>
                <TableHead className="text-right">Adjust</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payrollData.map(p => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell><Badge variant="secondary">{p.department}</Badge></TableCell>
                  <TableCell className="text-right">${p.salary.toLocaleString()}</TableCell>
                  <TableCell className="text-right text-destructive">-${p.tax.toLocaleString()}</TableCell>
                  <TableCell className="text-right text-destructive">-${p.insurance.toLocaleString()}</TableCell>
                  <TableCell className="text-right text-destructive">{p.custom > 0 ? `-$${p.custom.toLocaleString()}` : '—'}</TableCell>
                  <TableCell className="text-right text-success">{p.bonus > 0 ? `+$${p.bonus.toLocaleString()}` : '—'}</TableCell>
                  <TableCell className="text-right text-success">+${p.commission.toLocaleString()}</TableCell>
                  <TableCell className="text-right font-bold">${p.netPay.toLocaleString()}</TableCell>
                  <TableCell className="text-right">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button size="sm" variant="ghost" onClick={() => {
                          setEditEmp(p.id);
                          setEditDeduction((customDeductions[p.id] || 0).toString());
                          setEditBonus((customBonuses[p.id] || 0).toString());
                        }}>Edit</Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-sm">
                        <DialogHeader><DialogTitle>Adjust {p.name}'s Pay</DialogTitle></DialogHeader>
                        <div className="grid gap-3 py-4">
                          <div className="space-y-1">
                            <Label>Additional Deduction ($)</Label>
                            <Input type="number" value={editDeduction} onChange={e => setEditDeduction(e.target.value)} />
                          </div>
                          <div className="space-y-1">
                            <Label>Bonus ($)</Label>
                            <Input type="number" value={editBonus} onChange={e => setEditBonus(e.target.value)} />
                          </div>
                        </div>
                        <Button onClick={saveAdjustment} className="w-full">Save</Button>
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={2} className="font-bold">Totals</TableCell>
                <TableCell className="text-right font-bold">${totals.salary.toLocaleString()}</TableCell>
                <TableCell colSpan={3} className="text-right font-bold text-destructive">-${totals.deductions.toLocaleString()}</TableCell>
                <TableCell colSpan={2} className="text-right font-bold text-success">+${(totals.bonus + totals.commission).toLocaleString()}</TableCell>
                <TableCell className="text-right font-bold">${totals.netPay.toLocaleString()}</TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Payroll;
