import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

export interface TableExport {
  title: string;
  columns: string[];
  rows: (string | number)[][];
  fileName?: string;
}

export const exportToPDF = ({ title, columns, rows, fileName }: TableExport) => {
  const doc = new jsPDF({ orientation: rows[0]?.length > 6 ? "landscape" : "portrait" });
  doc.setFontSize(16);
  doc.text(title, 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(new Date().toLocaleString(), 14, 25);
  autoTable(doc, {
    head: [columns],
    body: rows.map((r) => r.map((c) => (c == null ? "" : String(c)))),
    startY: 30,
    styles: { fontSize: 9 },
    headStyles: { fillColor: [37, 99, 235] },
  });
  doc.save(`${fileName ?? title.toLowerCase().replace(/\s+/g, "-")}.pdf`);
};

export const exportToExcel = ({ title, columns, rows, fileName }: TableExport) => {
  const ws = XLSX.utils.aoa_to_sheet([columns, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, title.slice(0, 28));
  XLSX.writeFile(wb, `${fileName ?? title.toLowerCase().replace(/\s+/g, "-")}.xlsx`);
};

export const generatePayslipPDF = (p: {
  name: string;
  department: string;
  monthLabel: string;
  salary: number;
  tax: number;
  insurance: number;
  custom: number;
  bonus: number;
  commission: number;
  netPay: number;
  company?: string;
}) => {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text(p.company ?? "Payslip", 14, 20);
  doc.setFontSize(11);
  doc.setTextColor(120);
  doc.text(`Pay Period: ${p.monthLabel}`, 14, 28);
  doc.setTextColor(0);
  doc.text(`Employee: ${p.name}`, 14, 40);
  doc.text(`Department: ${p.department}`, 14, 47);

  const fmt = (v: number) => `M ${v.toLocaleString()}`;
  autoTable(doc, {
    startY: 55,
    head: [["Description", "Amount"]],
    body: [
      ["Gross Salary", fmt(p.salary)],
      ["Tax (10%)", `-${fmt(p.tax)}`],
      ["Insurance", `-${fmt(p.insurance)}`],
      ["Other Deductions", p.custom > 0 ? `-${fmt(p.custom)}` : "—"],
      ["Bonus", p.bonus > 0 ? `+${fmt(p.bonus)}` : "—"],
      ["Commission", `+${fmt(p.commission)}`],
    ],
    headStyles: { fillColor: [37, 99, 235] },
    styles: { fontSize: 11 },
  });
  const finalY = (doc as any).lastAutoTable.finalY + 8;
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text(`NET PAY: ${fmt(p.netPay)}`, 14, finalY);
  doc.save(`payslip-${p.name.replace(/\s+/g, "-")}-${p.monthLabel.replace(/\s+/g, "-")}.pdf`);
};
