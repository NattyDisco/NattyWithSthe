import { Button } from "@/components/ui/button";
import { exportToPDF, exportToExcel, type TableExport } from "@/lib/exporters";
import { FileText, FileSpreadsheet, FileDown, Printer } from "lucide-react";
import * as XLSX from "xlsx";

interface Props {
  title: string;
  columns: string[];
  rows: (string | number)[][];
  fileName?: string;
  /** Optional extra text appended to the report header. */
  summaryHtml?: string;
}

export const ReportExportBar = ({ title, columns, rows, fileName, summaryHtml }: Props) => {
  const payload: TableExport = { title, columns, rows, fileName };

  const handleCSV = () => {
    const csv = [columns.join(","), ...rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName ?? title.toLowerCase().replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    const w = window.open("", "_blank", "width=900,height=700");
    if (!w) return;
    const header = summaryHtml
      ? `<div style="margin-bottom:16px;font-size:12px;color:#444">${summaryHtml}</div>`
      : "";
    const table = `<table border="1" cellspacing="0" cellpadding="6" style="width:100%;border-collapse:collapse;font-size:12px">
      <thead><tr>${columns.map((c) => `<th style="background:#f1f5f9">${c}</th>`).join("")}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c ?? ""}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    w.document.write(`<html><head><title>${title}</title></head><body style="font-family:Inter,Arial,sans-serif;padding:24px">
      <h2>${title}</h2><p style="color:#666;font-size:12px">Generated: ${new Date().toLocaleString()}</p>
      ${header}${table}<script>window.onload=()=>window.print()</script></body></html>`);
    w.document.close();
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" onClick={() => exportToPDF(payload)} className="gap-1.5">
        <FileText className="h-4 w-4" /> PDF
      </Button>
      <Button size="sm" variant="outline" onClick={() => exportToExcel(payload)} className="gap-1.5">
        <FileSpreadsheet className="h-4 w-4" /> Excel
      </Button>
      <Button size="sm" variant="outline" onClick={handleCSV} className="gap-1.5">
        <FileDown className="h-4 w-4" /> CSV
      </Button>
      <Button size="sm" variant="outline" onClick={handlePrint} className="gap-1.5">
        <Printer className="h-4 w-4" /> Print
      </Button>
    </div>
  );
};

// Re-export for convenience
export { XLSX };
