import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { STATUS_COLORS, STATUS_LABEL, type AttendanceRow } from "@/lib/employeeApi";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Clock, LogIn, LogOut, StickyNote } from "lucide-react";

interface Props {
  year: number;
  month: number; // 0-indexed
  records: AttendanceRow[];
  onSelectDate?: (date: string) => void;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const fmtTime = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—");

export const AttendanceCalendar = ({ year, month, records, onSelectDate }: Props) => {
  const [selected, setSelected] = useState<AttendanceRow | null>(null);

  const byDate = useMemo(() => {
    const map = new Map<string, AttendanceRow>();
    for (const r of records) map.set(r.date, r);
    return map;
  }, [records]);

  const firstDay = new Date(year, month, 1);
  // Convert Sun=0..Sat=6 to Mon=0..Sun=6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const handleClick = (d: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const rec = byDate.get(dateStr);
    if (rec) {
      setSelected(rec);
      onSelectDate?.(dateStr);
    } else {
      onSelectDate?.(dateStr);
    }
  };

  return (
    <>
      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-center text-[11px] font-medium text-muted-foreground py-1">
            {w}
          </div>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <div key={`e${i}`} />;
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          const rec = byDate.get(dateStr);
          const dow = new Date(year, month, d).getDay();
          const isWeekend = dow === 0 || dow === 6;
          const color = rec ? STATUS_COLORS[rec.status] || "#9ca3af" : isWeekend ? "#9ca3af" : undefined;
          return (
            <button
              key={d}
              type="button"
              onClick={() => handleClick(d)}
              className={cn(
                "aspect-square rounded-lg text-xs flex flex-col items-center justify-center border transition-all",
                "hover:scale-[1.03] hover:shadow-sm",
                color
                  ? "text-white border-transparent font-medium"
                  : "border-border/60 text-muted-foreground bg-muted/30"
              )}
              style={color ? { backgroundColor: color } : undefined}
              title={rec ? STATUS_LABEL[rec.status] || rec.status : dateStr}
            >
              <span className="font-semibold">{d}</span>
              {rec && (
                <span className="text-[9px] leading-none mt-0.5 opacity-90 max-w-full truncate px-0.5">
                  {STATUS_LABEL[rec.status] || rec.status}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {selected && new Date(selected.date).toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <span
                  className="px-2 py-1 rounded-full text-white text-xs font-medium"
                  style={{ backgroundColor: STATUS_COLORS[selected.status] || "#9ca3af" }}
                >
                  {STATUS_LABEL[selected.status] || selected.status}
                </span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <LogIn className="h-4 w-4" /> Check In: <span className="text-foreground">{fmtTime(selected.check_in)}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <LogOut className="h-4 w-4" /> Check Out: <span className="text-foreground">{fmtTime(selected.check_out)}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4" /> Hours: <span className="text-foreground">{selected.hours_worked ?? "—"}</span>
              </div>
              {selected.notes && (
                <div className="flex items-start gap-2 text-muted-foreground">
                  <StickyNote className="h-4 w-4 mt-0.5" /> <span className="text-foreground">{selected.notes}</span>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
