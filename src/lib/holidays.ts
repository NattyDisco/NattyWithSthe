import { supabase } from "@/integrations/supabase/client";

export interface HolidayInfo {
  id: string;
  holiday_name: string;
  holiday_date: string;
  country: string;
  region?: string | null;
  holiday_type: string;
  is_recurring: boolean;
  is_working_day: boolean;
  is_active: boolean;
  description?: string | null;
}

export async function getPublicHolidays(
  companyId: string,
  year: number
): Promise<HolidayInfo[]> {
  const startDate = `${year}-01-01`;
  const endDate = `${year}-12-31`;

  const { data, error } = await supabase
    .from("public_holidays")
    .select("id, holiday_name, holiday_date, country, region, holiday_type, is_recurring, is_working_day, is_active, description")
    .eq("company_id", companyId)
    .eq("is_active", true)
    .gte("holiday_date", startDate)
    .lte("holiday_date", endDate)
    .order("holiday_date", { ascending: true });

  if (error) {
    console.error("Failed to load public holidays:", error);
    return [];
  }

  return (data || []) as HolidayInfo[];
}

export async function getPublicHoliday(
  companyId: string,
  dateStr: string
): Promise<HolidayInfo | null> {
  const { data, error } = await supabase
    .from("public_holidays")
    .select("id, holiday_name, holiday_date, country, region, holiday_type, is_recurring, is_working_day, is_active, description")
    .eq("company_id", companyId)
    .eq("holiday_date", dateStr)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    console.error("Failed to load public holiday:", error);
    return null;
  }

  return data ? (data as HolidayInfo) : null;
}

export function isPublicHoliday(
  holidays: HolidayInfo[],
  dateStr: string
): boolean {
  return holidays.some((h) => h.holiday_date === dateStr);
}

export function getHolidayInfo(
  holidays: HolidayInfo[],
  dateStr: string
): HolidayInfo | undefined {
  return holidays.find((h) => h.holiday_date === dateStr);
}

export function buildHolidayLookup(
  holidays: HolidayInfo[]
): Map<string, HolidayInfo> {
  const map = new Map<string, HolidayInfo>();
  for (const h of holidays) {
    map.set(h.holiday_date, h);
  }
  return map;
}
