import { anonSupabase } from "@/integrations/supabase/client";
import type { PublicHoliday } from "@/types/leave";

export interface WorkingDaysSettings {
  weekendDays: number[];
  holidays?: PublicHoliday[];
  halfDayDates?: string[];
  workingDaysPerWeek?: number;
}

export function isWorkingDay(date: Date, settings: WorkingDaysSettings): boolean {
  const dayOfWeek = date.getDay();
  if (settings.weekendDays.includes(dayOfWeek)) return false;
  const dateStr = date.toISOString().split("T")[0];
  if (settings.holidays?.some((h) => h.holiday_date === dateStr && h.is_working_day === false)) return false;
  return true;
}

export function isHalfDay(date: Date, settings: WorkingDaysSettings): boolean {
  const dateStr = date.toISOString().split("T")[0];
  return (settings.halfDayDates ?? []).includes(dateStr);
}

export function getWorkingDayWeight(date: Date, settings: WorkingDaysSettings): number {
  if (!isWorkingDay(date, settings)) return 0;
  if (isHalfDay(date, settings)) return 0.5;
  return 1;
}

export function calculateWorkingDays(startDate: Date, endDate: Date, settings: WorkingDaysSettings): number {
  const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  let count = 0;
  const current = new Date(start);
  while (current <= end) {
    count += getWorkingDayWeight(current, settings);
    current.setDate(current.getDate() + 1);
  }
  return count;
}

export async function getHolidaysInRange(startDate: Date, endDate: Date, companyId: string): Promise<PublicHoliday[]> {
  const { data, error } = await anonSupabase
    .from("public_holidays")
    .select("*")
    .eq("company_id", companyId)
    .gte("holiday_date", startDate.toISOString().split("T")[0])
    .lte("holiday_date", endDate.toISOString().split("T")[0])
    .eq("is_active", true)
    .order("holiday_date", { ascending: true });
  if (error) throw error;
  return (data ?? []) as PublicHoliday[];
}