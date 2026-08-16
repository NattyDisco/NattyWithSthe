import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, startOfWeek, endOfWeek } from "date-fns";
import type { LeaveCalendarEvent } from "@/types/leave";

interface LeaveCalendarProps {
  events: LeaveCalendarEvent[];
  currentDate: Date;
  onDateChange: (date: Date) => void;
  onEventClick?: (event: LeaveCalendarEvent) => void;
  showDepartmentFilter?: boolean;
  departments?: string[];
  selectedDepartment?: string;
  onDepartmentChange?: (dept: string) => void;
}

const leaveTypeColors: Record<string, string> = {
  annual: "bg-primary/20 text-primary border-primary/30",
  sick: "bg-warning/20 text-warning border-warning/30",
  compassionate: "bg-destructive/20 text-destructive border-destructive/30",
  maternity: "bg-pink-500/20 text-pink-500 border-pink-500/30",
  paternity: "bg-blue-500/20 text-blue-500 border-blue-500/30",
  unpaid: "bg-muted text-muted-foreground border-muted/30",
  study: "bg-accent/20 text-accent border-accent/30",
  other: "bg-secondary/20 text-secondary border-secondary/30",
};

const statusColors: Record<string, string> = {
  approved: "border-l-success",
  pending: "border-l-warning",
  rejected: "border-l-destructive",
  cancelled: "border-l-muted",
};

export function LeaveCalendar({
  events,
  currentDate,
  onDateChange,
  onEventClick,
  showDepartmentFilter,
  departments,
  selectedDepartment,
  onDepartmentChange,
}: LeaveCalendarProps) {
  const days = useMemo(() => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calendarStart = startOfWeek(monthStart);
    const calendarEnd = endOfWeek(monthEnd);
    return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  }, [currentDate]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, LeaveCalendarEvent[]>();
    events.forEach((event) => {
      const start = new Date(event.start_date);
      const end = new Date(event.end_date);
      const eventDays = eachDayOfInterval({ start, end });
      eventDays.forEach((day) => {
        const key = format(day, "yyyy-MM-dd");
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(event);
      });
    });
    return map;
  }, [events]);

  const getEventsForDay = (day: Date) => {
    const key = format(day, "yyyy-MM-dd");
    return eventsByDate.get(key) || [];
  };

  const exportCalendar = () => {
    const csv = [
      ["Date", "Employee", "Department", "Leave Type", "Status"].join(","),
      ...days
        .filter((day) => isSameMonth(day, currentDate))
        .flatMap((day) =>
          getEventsForDay(day).map((event) =>
            [
              format(day, "yyyy-MM-dd"),
              event.employee_name,
              event.department,
              event.leave_type_name,
              event.status,
            ].join(",")
          )
        ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `leave-calendar-${format(currentDate, "yyyy-MM")}.csv`;
    a.click();
  };

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <CardTitle>Leave Calendar</CardTitle>
        <div className="flex items-center gap-2">
          {showDepartmentFilter && departments && (
            <Select value={selectedDepartment} onValueChange={onDepartmentChange}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button variant="outline" size="icon" onClick={() => onDateChange(subMonths(currentDate, 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="font-medium min-w-[120px] text-center">{format(currentDate, "MMMM yyyy")}</span>
          <Button variant="outline" size="icon" onClick={() => onDateChange(addMonths(currentDate, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={exportCalendar}>
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((day) => {
            const dayEvents = getEventsForDay(day);
            const isCurrentMonth = isSameMonth(day, currentDate);
            const isToday = isSameDay(day, new Date());

            return (
              <div
                key={day.toISOString()}
                className={`
                  min-h-[60px] sm:min-h-[80px] p-1 rounded-lg border transition-colors
                  ${isCurrentMonth ? "bg-background hover:bg-muted/50" : "bg-muted/30"}
                  ${isToday ? "ring-2 ring-primary ring-offset-1" : ""}
                `}
              >
                <div className={`text-xs font-medium mb-1 ${isCurrentMonth ? "" : "text-muted-foreground"}`}>
                  {format(day, "d")}
                </div>
                <div className="space-y-0.5">
                  {dayEvents.slice(0, 2).map((event, idx) => (
                    <div
                      key={idx}
                      className={`
                        text-[10px] sm:text-xs px-1 py-0.5 rounded truncate cursor-pointer
                        border-l-2 ${statusColors[event.status] || ""}
                        ${leaveTypeColors[event.leave_type_code] || "bg-muted"}
                      `}
                      onClick={() => onEventClick?.(event)}
                      title={`${event.employee_name} - ${event.leave_type_name}`}
                    >
                      {event.employee_name.split(" ")[0]}
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <div className="text-[10px] text-muted-foreground px-1">
                      +{dayEvents.length - 2} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
