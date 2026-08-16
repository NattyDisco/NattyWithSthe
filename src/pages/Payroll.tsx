import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useEmployees } from "@/context/EmployeeContext";
import { useSystemSettings } from "@/context/SystemSettingsContext";
import { EmployeeSearchSelect } from "@/components/EmployeeSearchSelect";
import { DollarSign, TrendingUp, TrendingDown, Wallet, Plus, Printer, Mail, FileText, FileDown, ArrowLeft, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { generatePayslipPDF } from "@/lib/exporters";
import { PageBackground } from "@/components/PageBackground";

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

interface PayrollEntry {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  salary: number;
  tax: number;
  insurance: number;
  deduction: number;
  bonus: number;
  commission: number;
  month: string;
  year: string;
}

const Payroll = () => {
  const { employees } = useEmployees();
  const { formatCurrency } = useSystemSettings();
  const navigate = useNavigate();
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth().toString());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [customDeductions, setCustomDeductions] = useState<Record<string, number>>({});
  const [customBonuses, setCustomBonuses] = useState<Record<string, number>>({});
  const [editEmp, setEditEmp] = useState<string | null>(null);
  const [editDeduction, setEditDeduction] = useState('');
  const [editBonus, setEditBonus] = useState('');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [printOpen, setPrintOpen] = useState(false);

  const [newOpen, setNewOpen] = useState(false);
  const [manualEntries, setManualEntries] = useState<PayrollEntry[]>([]);
  const [newForm, setNewForm] = useState({
    employeeId: '', employeeName: '', department: '', salary: '', tax: '', insurance: '', deduction: '', bonus: '', commission: '',
  });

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

  const filteredManual = manualEntries.filter(e => e.month === selectedMonth && e.year === selectedYear);
  const manualPayroll = filteredManual.map(e => {
    const totalDeductions = e.tax + e.insurance + e.deduction;
    const netPay = e.salary - totalDeductions + e.commission + e.bonus;
    return { id: e.id, name: e.employeeName, department: e.department, salary: e.salary, tax: e.tax, insurance: e.insurance, custom: e.deduction, bonus: e.bonus, commission: e.commission, totalDeductions, netPay };
  });

  const allPayroll = useMemo(() => [...payrollData, ...manualPayroll], [payrollData, manualPayroll]);

  const totals = allPayroll.reduce(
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

  const handleNewPayroll = () => {
    if (!newForm.employeeId || !newForm.salary) {
      toast.warning("Employee name and salary are required");
      return;
    }
    const entry: PayrollEntry = {
      id: `manual-${Date.now()}`,
      employeeId: newForm.employeeId,
      employeeName: newForm.employeeName,
      department: newForm.department || 'General',
      salary: parseFloat(newForm.salary) || 0,
      tax: parseFloat(newForm.tax) || 0,
      insurance: parseFloat(newForm.insurance) || 0,
      deduction: parseFloat(newForm.deduction) || 0,
      bonus: parseFloat(newForm.bonus) || 0,
      commission: parseFloat(newForm.commission) || 0,
      month: selectedMonth,
      year: selectedYear,
    };
    setManualEntries(prev => [...prev, entry]);
    setNewForm({ employeeId: '', employeeName: '', department: '', salary: '', tax: '', insurance: '', deduction: '', bonus: '', commission: '' });
    setNewOpen(false);
    toast.success("Payroll entry added");
  };

  const removeManualEntry = (entryId: string) => {
    setManualEntries(prev => prev.filter(e => e.id !== entryId));
    setSelectedIds(prev => prev.filter(id => id !== entryId));
    toast.success("Payroll entry removed");
  };

  const fmt = (v: number) => formatCurrency(v, { decimals: 0 });

  const monthLabel = `${months[parseInt(selectedMonth)]} ${selectedYear}`;
  const allIds = useMemo(() => allPayroll.map(p => p.id), [allPayroll]);
  const allSelected = selectedIds.length > 0 && selectedIds.length === allIds.length;
  const toggleAll = () => setSelectedIds(allSelected ? [] : allIds);
  const toggleOne = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const selectedPayroll = allPayroll.filter(p => selectedIds.includes(p.id));
  const findEmail = (payrollId: string) => employees.find(e => e.id === payrollId)?.email || "";

  const buildPayslipText = (p: typeof allPayroll[number]) => [
    `PAYSLIP — ${monthLabel}`,
    `Employee: ${p.name}`,
    `Department: ${p.department}`,
    `------------------------------`,
    `Gross Salary:       ${fmt(p.salary)}`,
    `Tax (10%):         -${fmt(p.tax)}`,
    `Insurance:         -${fmt(p.insurance)}`,
    `Other Deductions:  ${p.custom > 0 ? `-${fmt(p.custom)}` : 'M 0'}`,
    `Bonus:             ${p.bonus > 0 ? `+${fmt(p.bonus)}` : 'M 0'}`,
    `Commission:        +${fmt(p.commission)}`,
    `------------------------------`,
    `NET PAY:            ${fmt(p.netPay)}`,
  ].join("\n");

  const buildPayslipHTML = (p: typeof allPayroll[number]) => `
    <div class="payslip">
      <h2>Payslip — ${monthLabel}</h2>
      <p><strong>Employee:</strong> ${p.name}<br/>
         <strong>Department:</strong> ${p.department}</p>
      <table>
        <tr><td>Gross Salary</td><td class="r">${fmt(p.salary)}</td></tr>
        <tr><td>Tax (10%)</td><td class="r neg">-${fmt(p.tax)}</td></tr>
        <tr><td>Insurance</td><td class="r neg">-${fmt(p.insurance)}</td></tr>
        <tr><td>Other Deductions</td><td class="r neg">${p.custom > 0 ? `-${fmt(p.custom)}` : '—'}</td></tr>
        <tr><td>Bonus</td><td class="r pos">${p.bonus > 0 ? `+${fmt(p.bonus)}` : '—'}</td></tr>
        <tr><td>Commission</td><td class="r pos">+${fmt(p.commission)}</td></tr>
        <tr class="total"><td><strong>Net Pay</strong></td><td class="r"><strong>${fmt(p.netPay)}</strong></td></tr>
      </table>
    </div>
  `;

  const handlePrintSelected = () => {
    if (selectedPayroll.length === 0) {
      toast.warning("Select at least one employee");
      return;
    }
    const html = `<!doctype html><html><head><title>Payslips — ${monthLabel}</title>
      <style>
        body{font-family:Arial,sans-serif;padding:24px;color:#111}
        .payslip{page-break-after:always;border:1px solid #ddd;padding:20px;margin-bottom:20px;border-radius:6px}
        .payslip:last-child{page-break-after:auto}
        h2{margin:0 0 12px;font-size:18px}
        table{width:100%;border-collapse:collapse;margin-top:8px}
        td{padding:6px 4px;border-bottom:1px dashed #eee;font-size:13px}
        .r{text-align:right}
        .neg{color:#b91c1c}
        .pos{color:#15803d}
        .total td{border-top:2px solid #111;border-bottom:none;padding-top:10px;font-size:15px}
        @media print { .noprint{display:none} }
      </style></head><body>
      <div class="noprint" style="margin-bottom:16px">
        <button onclick="window.print()">Print</button>
      </div>
      ${selectedPayroll.map(buildPayslipHTML).join("")}
      </body></html>`;
    const w = window.open("", "_blank", "width=800,height=900");
    if (!w) { toast.error("Allow pop-ups to print payslips"); return; }
    w.document.write(html);
    w.document.close();
    setTimeout(() => w.print(), 300);
  };

  const handleEmailSelected = () => {
    if (selectedPayroll.length === 0) {
      toast.warning("Select at least one employee");
      return;
    }
    let sent = 0;
    let missing = 0;
    selectedPayroll.forEach((p, idx) => {
      const email = findEmail(p.id);
      if (!email) { missing += 1; return; }
      const subject = encodeURIComponent(`Payslip — ${monthLabel}`);
      const body = encodeURIComponent(
        `Dear ${p.name},\n\nPlease find your payslip for ${monthLabel} below.\n\n${buildPayslipText(p)}\n\nRegards,\nPayroll`
      );
      setTimeout(() => {
        window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
      }, idx * 400);
      sent += 1;
    });
    if (sent > 0) toast.success(`Opening email for ${sent} employee${sent > 1 ? 's' : ''}`);
    if (missing > 0) toast.warning(`${missing} employee${missing > 1 ? 's' : ''} skipped (no email on file)`);
  };

  return (
    <PageBackground variant="payroll">
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Payroll Management</h1>
            <p className="text-muted-foreground">Monthly salary breakdown with deductions, tax, and bonuses.</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Button onClick={() => setNewOpen(true)} size="sm" className="h-9 sm:h-10">
              <Plus className="h-4 w-4 mr-2" />New Payroll Entry
            </Button>
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-[100px] sm:w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {months.map((m, i) => <SelectItem key={i} value={i.toString()}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-[80px] sm:w-[100px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {[
            { label: "Gross Salary", value: totals.salary, icon: DollarSign, iconColor: "text-primary", bg: "bg-primary/10" },
            { label: "Total Deductions", value: totals.deductions, icon: TrendingDown, iconColor: "text-destructive", bg: "bg-destructive/10" },
            { label: "Bonuses + Commissions", value: totals.bonus + totals.commission, icon: TrendingUp, iconColor: "text-success", bg: "bg-success/10" },
            { label: "Net Payable", value: totals.netPay, icon: Wallet, iconColor: "text-info", bg: "bg-info/10" },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">{s.label}</p>
                    <p className="text-2xl font-bold tracking-tight">{fmt(s.value)}</p>
                  </div>
                  <div className={`h-12 w-12 rounded-2xl ${s.bg} flex items-center justify-center`}>
                    <s.icon className={`h-6 w-6 ${s.iconColor}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {}
        <Card>
          <CardHeader className="pb-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <FileText className="h-5 w-5 text-primary" />
                    Payslip Distribution
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Select employees, then print payslips or send them to their registered email.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  <Button variant="outline" size="sm" onClick={toggleAll} className="h-8 sm:h-9 text-xs sm:text-sm">
                    {allSelected ? "Clear selection" : "Select all"}
                  </Button>
                  <Badge variant="secondary" className="text-xs">{selectedIds.length} selected</Badge>
                  <Button size="sm" variant="outline" onClick={handlePrintSelected} disabled={selectedIds.length === 0} className="h-8 sm:h-9 text-xs sm:text-sm">
                    <Printer className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1" /> Print
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => {
                    if (selectedPayroll.length === 0) { toast.warning("Select at least one employee"); return; }
                    selectedPayroll.forEach(p => generatePayslipPDF({
                      name: p.name, department: p.department, monthLabel,
                      salary: p.salary, tax: p.tax, insurance: p.insurance,
                      custom: p.custom, bonus: p.bonus, commission: p.commission, netPay: p.netPay,
                    }));
                    toast.success(`${selectedPayroll.length} payslip PDF${selectedPayroll.length > 1 ? "s" : ""} downloaded`);
                  }} disabled={selectedIds.length === 0} className="h-8 sm:h-9 text-xs sm:text-sm">
                    <FileDown className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1" /> PDF
                  </Button>
                  <Button size="sm" onClick={handleEmailSelected} disabled={selectedIds.length === 0} className="h-8 sm:h-9 text-xs sm:text-sm">
                    <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1" /> Email payslips
                  </Button>
                 </div>
               </div>
           </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{months[parseInt(selectedMonth)]} {selectedYear} Payroll</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10 whitespace-nowrap">
                      <Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Select all" />
                    </TableHead>
                    <TableHead className="whitespace-nowrap">Employee</TableHead>
                    <TableHead className="whitespace-nowrap">Email</TableHead>
                    <TableHead className="whitespace-nowrap">Dept</TableHead>
                    <TableHead className="text-right whitespace-nowrap">Salary</TableHead>
                    <TableHead className="text-right whitespace-nowrap">Tax (10%)</TableHead>
                    <TableHead className="text-right whitespace-nowrap">Insurance</TableHead>
                    <TableHead className="text-right whitespace-nowrap">Other Ded.</TableHead>
                    <TableHead className="text-right whitespace-nowrap">Bonus</TableHead>
                    <TableHead className="text-right whitespace-nowrap">Commission</TableHead>
                    <TableHead className="text-right whitespace-nowrap">Net Pay</TableHead>
                    <TableHead className="text-right whitespace-nowrap">Adjust</TableHead>
                  </TableRow>
                </TableHeader>
              <TableBody>
                {allPayroll.map(p => (
                  <TableRow key={p.id} data-state={selectedIds.includes(p.id) ? "selected" : undefined}>
                    <TableCell>
                      <Checkbox
                        checked={selectedIds.includes(p.id)}
                        onCheckedChange={() => toggleOne(p.id)}
                        aria-label={`Select ${p.name}`}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{findEmail(p.id) || <span className="italic">no email</span>}</TableCell>
                    <TableCell><Badge variant="secondary">{p.department}</Badge></TableCell>
                    <TableCell className="text-right">{fmt(p.salary)}</TableCell>
                    <TableCell className="text-right text-destructive">-{fmt(p.tax)}</TableCell>
                    <TableCell className="text-right text-destructive">-{fmt(p.insurance)}</TableCell>
                    <TableCell className="text-right text-destructive">{p.custom > 0 ? `-${fmt(p.custom)}` : '—'}</TableCell>
                    <TableCell className="text-right text-success">{p.bonus > 0 ? `+${fmt(p.bonus)}` : '—'}</TableCell>
                    <TableCell className="text-right text-success">+{fmt(p.commission)}</TableCell>
                    <TableCell className="text-right font-bold">{fmt(p.netPay)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button size="sm" variant="ghost" onClick={() => {
                              setEditEmp(p.id);
                              setEditDeduction((customDeductions[p.id] || 0).toString());
                              setEditBonus((customBonuses[p.id] || 0).toString());
                            }}>Edit</Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-sm">
                            <DialogHeader><DialogTitle>Adjust {p.name}'s Pay</DialogTitle><DialogDescription>Modify bonus, deduction, or payroll status for this entry.</DialogDescription></DialogHeader>
                             <div className="flex-1 overflow-y-auto min-h-0">
                              <div className="grid gap-3 py-2">
                                <div className="space-y-1">
                                  <Label>Additional Deduction (M)</Label>
                                  <Input type="number" value={editDeduction} onChange={e => setEditDeduction(e.target.value)} />
                                </div>
                                <div className="space-y-1">
                                  <Label>Bonus (M)</Label>
                                  <Input type="number" value={editBonus} onChange={e => setEditBonus(e.target.value)} />
                                </div>
                              </div>
                            </div>
                            <DialogFooter>
                              <Button variant="outline" onClick={() => setEditEmp(null)}>Cancel</Button>
                              <Button onClick={saveAdjustment} className="h-10">Save</Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                        {p.id.startsWith('manual-') && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => removeManualEntry(p.id)}
                            aria-label={`Delete ${p.name} payroll entry`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={4} className="font-bold">Totals</TableCell>
                  <TableCell className="text-right font-bold">{fmt(totals.salary)}</TableCell>
                  <TableCell colSpan={3} className="text-right font-bold text-destructive">-{fmt(totals.deductions)}</TableCell>
                  <TableCell colSpan={2} className="text-right font-bold text-success">+{fmt(totals.bonus + totals.commission)}</TableCell>
                  <TableCell className="text-right font-bold">{fmt(totals.netPay)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </CardContent>
      </Card>

        {}
        <Dialog open={newOpen} onOpenChange={setNewOpen}>
          <DialogContent className="max-w-2xl" onOpenAutoFocus={(e) => e.preventDefault()}>
            <DialogHeader>
              <DialogTitle>New Payroll Entry</DialogTitle>
              <DialogDescription>Add a manual payroll record for {months[parseInt(selectedMonth)]} {selectedYear}.</DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto min-h-0">
              <div className="grid gap-3">
              <div className="space-y-1">
                <Label>Employee Name *</Label>
                <EmployeeSearchSelect
                  value={newForm.employeeId}
                  onValueChange={(empId) => {
                    const emp = employees.find(e => e.id === empId);
                    setNewForm(prev => ({
                      ...prev,
                      employeeId: empId,
                      employeeName: emp?.name || '',
                      department: emp?.department || '',
                      salary: prev.salary || (emp?.salary ? String(emp.salary) : ''),
                    }));
                  }}
                  placeholder="Select employee"
                  searchPlaceholder="Search employees..."
                  allowClear={true}
                />
               </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Department</Label>
                  <Input value={newForm.department} onChange={e => setNewForm(prev => ({ ...prev, department: e.target.value }))} placeholder="e.g. Finance" />
                </div>
                <div className="space-y-1">
                  <Label>Gross Salary (M) *</Label>
                  <Input type="number" value={newForm.salary} onChange={e => setNewForm(prev => ({ ...prev, salary: e.target.value }))} placeholder="0" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Tax (M)</Label>
                  <Input type="number" value={newForm.tax} onChange={e => setNewForm(prev => ({ ...prev, tax: e.target.value }))} placeholder="0" />
                </div>
                <div className="space-y-1">
                  <Label>Insurance (M)</Label>
                  <Input type="number" value={newForm.insurance} onChange={e => setNewForm(prev => ({ ...prev, insurance: e.target.value }))} placeholder="0" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Other Deductions (M)</Label>
                  <Input type="number" value={newForm.deduction} onChange={e => setNewForm(prev => ({ ...prev, deduction: e.target.value }))} placeholder="0" />
                </div>
                <div className="space-y-1">
                  <Label>Bonus (M)</Label>
                  <Input type="number" value={newForm.bonus} onChange={e => setNewForm(prev => ({ ...prev, bonus: e.target.value }))} placeholder="0" />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Commission (M)</Label>
                <Input type="number" value={newForm.commission} onChange={e => setNewForm(prev => ({ ...prev, commission: e.target.value }))} placeholder="0" />
              </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setNewOpen(false)} className="h-10">Cancel</Button>
              <Button onClick={handleNewPayroll} className="h-10">Add Entry</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </PageBackground>
  );
};

export default Payroll;
