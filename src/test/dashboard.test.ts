import { describe, it, expect } from "vitest";
import { computeStats } from "@/pages/employee/Dashboard";
import type { AttendanceRow, HolidayInfo, LeaveRow } from "@/lib/employeeApi";

describe("Employee Dashboard computeStats", () => {
  const basePeriod = {
    mode: "month" as const,
    fromDate: "2026-01-01",
    toDate: "2026-01-31",
    label: "January 2026",
  };

  const mkRecord = (date: string, status: string, hours: number = 8): AttendanceRow => ({
    id: `test-${date}`,
    date,
    check_in: null,
    check_out: null,
    status,
    hours_worked: hours,
    notes: null,
  });

  const mkLeave = (start: string, end: string, type: string, status: string = "approved"): LeaveRow => ({
    id: `leave-${start}`,
    employee_id: "emp1",
    employee_name: "Test",
    type,
    start_date: start,
    end_date: end,
    reason: null,
    status,
    created_at: new Date().toISOString(),
  });

  it("calculates present/absent/sick/leave/holiday for the selected period only", () => {
    const records = [
      mkRecord("2026-01-05", "P", 8),
      mkRecord("2026-01-06", "P", 8),
      mkRecord("2026-01-07", "A", 0),
      mkRecord("2026-01-08", "S", 0),
      mkRecord("2026-01-09", "L", 0),
      mkRecord("2026-01-10", "H", 0),
      mkRecord("2026-02-01", "P", 8),
    ];
    const stats = computeStats(records, basePeriod, [], []);
    expect(stats.present).toBe(2);
    expect(stats.absent).toBe(1);
    expect(stats.sick).toBe(1);
    expect(stats.annualLeave).toBe(1);
    expect(stats.holiday).toBe(1);
  });

  it("ignores records outside the selected period", () => {
    const records = [
      mkRecord("2025-12-25", "P", 8),
      mkRecord("2026-01-05", "P", 8),
      mkRecord("2026-02-01", "P", 8),
    ];
    const stats = computeStats(records, basePeriod, [], []);
    expect(stats.present).toBe(1);
  });

  it("does not count future dates as absent", () => {
    const futurePeriod = {
      mode: "month" as const,
      fromDate: "2099-01-01",
      toDate: "2099-01-31",
      label: "January 2099",
    };
    const records: AttendanceRow[] = [];
    const stats = computeStats(records, futurePeriod, [], []);
    expect(stats.absent).toBe(0);
    expect(stats.applicableWorkingDays).toBe(0);
  });

  it("counts holidays even without attendance records", () => {
    const records = [mkRecord("2026-01-05", "P", 8)];
    const holidays: HolidayInfo[] = [
      {
        id: "h1",
        company_id: "c1",
        holiday_name: "New Year",
        holiday_date: "2026-01-01",
        year: 2026,
        is_recurring: true,
        is_working_day: false,
        holiday_type: "public",
        is_active: true,
      },
    ];
    const stats = computeStats(records, basePeriod, holidays, []);
    expect(stats.holiday).toBe(1);
  });

  it("calculates overtime correctly", () => {
    const records = [
      mkRecord("2026-01-05", "P", 10),
      mkRecord("2026-01-06", "P", 8),
    ];
    const stats = computeStats(records, basePeriod, [], []);
    expect(stats.hours).toBe(18);
    expect(stats.overtime).toBe(2);
  });

  it("calculates attendance rate based on applicable working days", () => {
    const records = [
      mkRecord("2026-01-05", "P", 8),
      mkRecord("2026-01-06", "P", 8),
      mkRecord("2026-01-07", "A", 0),
    ];
    const stats = computeStats(records, basePeriod, [], []);
    expect(stats.applicableWorkingDays).toBeGreaterThan(0);
    expect(stats.attendanceRate).toBeGreaterThanOrEqual(0);
    expect(stats.attendanceRate).toBeLessThanOrEqual(100);
  });

  it("returns zero counts when no records exist but period is not all-time", () => {
    const stats = computeStats([], basePeriod, [], []);
    expect(stats.present).toBe(0);
    expect(stats.absent).toBe(0);
    expect(stats.totalRecords).toBe(0);
  });

  it("handles all-time mode without skipping future dates", () => {
    const allTimePeriod = {
      mode: "all" as const,
      fromDate: "2000-01-01",
      toDate: "2099-12-31",
      label: "All Time",
    };
    const records = [mkRecord("2099-12-31", "P", 8)];
    const stats = computeStats(records, allTimePeriod, [], []);
    expect(stats.present).toBe(1);
  });

  it("counts approved leave days within the period", () => {
    const records = [mkRecord("2026-01-05", "P", 8)];
    const leaves = [mkLeave("2026-01-06", "2026-01-08", "annual")];
    const stats = computeStats(records, basePeriod, [], leaves);
    expect(stats.annualLeave).toBeGreaterThan(0);
  });
});