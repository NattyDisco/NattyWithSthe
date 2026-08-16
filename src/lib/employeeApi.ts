import { anonSupabase } from "@/integrations/supabase/client";
import { statusConfig } from "@/data/mockData";

export interface AttendanceRow {
  id: string;
  date: string;
  check_in: string | null;
  check_out: string | null;
  status: string;
  hours_worked: number | null;
  notes: string | null;
}

export interface LeaveRow {
  id: string;
  employee_id: string;
  employee_name: string;
  type: string;
  start_date: string;
  end_date: string;
  reason: string | null;
  status: string;
  created_at: string;
}

export interface HolidayInfo {
  id: string;
  company_id: string;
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

export interface AnnouncementRow {
  id: string;
  title: string;
  content: string;
  priority: string;
  created_at: string;
}

export interface DocRow {
  id: string;
  name: string;
  type: string;
  registered_date: string;
  expiry_date: string;
  file_url: string | null;
  notes: string | null;
}

export interface EmployeeProfile {
  id: string;
  name: string;
  department: string;
  position: string;
  email?: string | null;
  phone: string;
  joinDate: string;
  salary: number;
  employee_id?: string | null;
  status?: string;
  photo_url?: string | null;
  user_id?: string | null;
  branch_id?: string | null;
  created_at?: string;
}

export const STATUS_COLORS: Record<string, string> = {
  P: "#22c55e",
  A: "#ef4444",
  S: "#f97316",
  L: "#eab308",
  H: "#3b82f6",
};

export const STATUS_LABEL: Record<string, string> = {
  P: "Present",
  A: "Absent",
  S: "Sick",
  L: "Leave",
  H: "Holiday",
};

export const LEAVE_TYPES = [
  { value: "annual", label: "Annual Leave" },
  { value: "sick", label: "Sick Leave" },
  { value: "compassionate", label: "Compassionate Leave" },
  { value: "maternity", label: "Maternity Leave" },
  { value: "paternity", label: "Paternity Leave" },
  { value: "unpaid", label: "Unpaid Leave" },
  { value: "study", label: "Study Leave" },
  { value: "other", label: "Other" },
];

export const leaveLabel = (v: string) => LEAVE_TYPES.find((t) => t.value === v)?.label || v;

export const toDateOnly = (d: Date) => d.toISOString().split("T")[0];

// ===================== ATTENDANCE =====================
export async function fetchAttendanceRange(
  employeeId: string,
  companyId: string,
  from: string,
  to: string
): Promise<AttendanceRow[]> {
  const { data, error } = await anonSupabase
    .from("attendance")
    .select("id, date, check_in, check_out, status, hours_worked, notes")
    .eq("company_id", companyId)
    .eq("employee_id", employeeId)
    .gte("date", from)
    .lte("date", to)
    .order("date", { ascending: true });

  if (error) throw error;
  return (data || []) as AttendanceRow[];
}

// Paginated full history (oldest -> newest) for "view all".
export async function fetchAttendancePage(
  employeeId: string,
  companyId: string,
  pageSize: number,
  fromDate?: string
): Promise<AttendanceRow[]> {
  let q = anonSupabase
    .from("attendance")
    .select("id, date, check_in, check_out, status, hours_worked, notes")
    .eq("company_id", companyId)
    .eq("employee_id", employeeId)
    .order("date", { ascending: false })
    .limit(pageSize);

  if (fromDate) q = q.lt("date", fromDate);

  const { data, error } = await q;
  if (error) throw error;
  return (data || []) as AttendanceRow[];
}

// ===================== LEAVE =====================
export async function fetchMyLeaves(employeeId: string, companyId: string): Promise<LeaveRow[]> {
  const { data, error } = await anonSupabase
    .from("leave_requests")
    .select("*")
    .eq("company_id", companyId)
    .eq("employee_id", employeeId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []) as LeaveRow[];
}

export async function fetchMyLeavesInRange(
  employeeId: string,
  companyId: string,
  from: string,
  to: string,
  status?: string,
): Promise<LeaveRow[]> {
  let q = anonSupabase
    .from("leave_requests")
    .select("*")
    .eq("company_id", companyId)
    .eq("employee_id", employeeId)
    .or(`start_date.lte.${to},end_date.gte.${from}`)
    .order("start_date", { ascending: true });

  if (status) {
    q = q.eq("status", status);
  }

  const { data, error } = await q;
  if (error) throw error;
  return (data || []) as LeaveRow[];
}

export async function applyLeave(input: {
  employeeId: string;
  companyId: string;
  employeeName: string;
  type: string;
  start_date: string;
  end_date: string;
  reason?: string;
}): Promise<void> {
  const { error } = await anonSupabase.from("leave_requests").insert({
    company_id: input.companyId,
    employee_id: input.employeeId,
    employee_name: input.employeeName,
    type: input.type,
    start_date: input.start_date,
    end_date: input.end_date,
    reason: input.reason || null,
    status: "pending",
  });
  if (error) throw error;

  const leaveLabel = input.type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const { createLeaveNotification } = await import("@/lib/leave/leaveApi");
  await createLeaveNotification({
    companyId: input.companyId,
    userId: input.employeeId,
    type: "leave_submitted",
    title: "Leave Request Submitted",
    message: `Your ${leaveLabel} request from ${input.start_date} to ${input.end_date} has been submitted for approval.`,
    data: { leave_type: input.type, start_date: input.start_date, end_date: input.end_date },
  });
}

export interface LeaveBalance {
  entitled: number;
  sickEntitled: number;
  sickUsed: number;
  sickPending: number;
  sickRemaining: number;
  annualUsed: number;
  annualPending: number;
  annualRemaining: number;
  used: number;
  pending: number;
  remaining: number;
}

// Compute leave balance with separate sick/annual tracking.
// Annual leave entitlement is 21 days. Sick leave entitlement is 10 days.
export function computeLeaveBalance(leaves: LeaveRow[]): LeaveBalance {
  const annualEntitled = 21;
  const sickEntitled = 10;
  const daysBetween = (a: string, b: string) => {
    const d1 = new Date(a).getTime();
    const d2 = new Date(b).getTime();
    return Math.max(1, Math.round((d2 - d1) / 86400000) + 1);
  };
  let annualUsed = 0;
  let annualPending = 0;
  let sickUsed = 0;
  let sickPending = 0;
  let otherUsed = 0;
  let otherPending = 0;
  for (const l of leaves) {
    const days = daysBetween(l.start_date, l.end_date);
    if (l.status === "approved") {
      if (l.type === "sick") sickUsed += days;
      else if (l.type === "annual") annualUsed += days;
      else otherUsed += days;
    } else if (l.status === "pending") {
      if (l.type === "sick") sickPending += days;
      else if (l.type === "annual") annualPending += days;
      else otherPending += days;
    }
  }
  const totalUsed = annualUsed + sickUsed + otherUsed;
  const totalPending = annualPending + sickPending + otherPending;
  return {
    entitled: annualEntitled + sickEntitled,
    sickEntitled,
    sickUsed,
    sickPending,
    sickRemaining: Math.max(0, sickEntitled - sickUsed),
    annualUsed,
    annualPending,
    annualRemaining: Math.max(0, annualEntitled - annualUsed),
    used: totalUsed,
    pending: totalPending,
    remaining: Math.max(0, annualEntitled - annualUsed) + Math.max(0, sickEntitled - sickUsed),
  };
}

// ===================== LEAVE TYPES & POLICIES =====================
export interface LeaveTypeRow {
  id: string;
  company_id: string;
  code: string;
  name: string;
  description: string | null;
  color: string;
  icon: string;
  is_active: boolean;
  is_paid: boolean;
  is_statutory: boolean;
  requires_approval: boolean;
  requires_document: boolean;
  approval_levels: number;
  max_consecutive_days: number | null;
  min_notice_days: number;
  carry_forward_enabled: boolean;
  carry_forward_max_days: number;
  carry_forward_expiry_months: number;
  display_order: number;
  metadata: Json | null;
  created_at: string;
  updated_at: string;
}

export interface LeavePolicyRow {
  id: string;
  company_id: string;
  leave_type_id: string;
  employee_category: string;
  country: string;
  region: string | null;
  entitlement_days: number;
  entitlement_unit: string;
  accrual_method: string;
  accrual_frequency: string;
  accrual_amount: number;
  accrual_cap: number | null;
  paid_percentage: number;
  min_notice_days: number;
  max_consecutive_days: number | null;
  requires_medical_certificate: boolean;
  certificate_after_days: number;
  carry_forward_enabled: boolean;
  carry_forward_max_days: number;
  carry_forward_expiry_months: number;
  probation_period_months: number;
  min_service_months: number;
  expiry_after_months: number | null;
  is_active: boolean;
  effective_from: string;
  effective_to: string | null;
  metadata: Json | null;
  created_at: string;
  updated_at: string;
}

export interface LeaveBalanceRow {
  id: string;
  company_id: string;
  employee_id: string;
  leave_type_id: string;
  policy_id: string | null;
  entitlement_days: number;
  used_days: number;
  accrued_days: number | null;
  carried_forward_days: number;
  adjusted_days: number;
  current_balance: number;
  is_active: boolean;
  expiry_date: string | null;
  reset_date: string | null;
  next_accrual_date: string | null;
  metadata: Json | null;
  created_at: string;
  updated_at: string;
}

export interface LeaveApprovalRow {
  id: string;
  company_id: string;
  leave_request_id: string;
  level: number;
  approver_id: string | null;
  approver_name: string;
  approver_role: string;
  action: string;
  comments: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeaveDocumentRow {
  id: string;
  company_id: string;
  leave_request_id: string;
  document_type: string;
  file_name: string;
  file_url: string;
  file_size: number | null;
  mime_type: string | null;
  is_verified: boolean;
  verified_by: string | null;
  verified_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeaveSettingsRow {
  id: string;
  company_id: string;
  allow_employee_cancel: boolean;
  cancel_before_start_days: number;
  auto_approve_threshold_days: number;
  balance_check_required: boolean;
  negative_balance_allowed: boolean;
  carry_forward_enabled: boolean;
  carry_forward_max_months: number;
  require_manager_approval: boolean;
  require_hr_approval: boolean;
  send_email_notifications: boolean;
  probation_period_months: number;
  leave_year_start_day: number;
  leave_year_start_month: number;
  working_days_per_week: number;
  weekend_days: number[];
  country: string;
  timezone: string;
  email_from_name: string | null;
  email_from_address: string | null;
  metadata: Json | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LeaveAuditLogRow {
  id: string;
  company_id: string;
  leave_request_id: string | null;
  employee_id: string | null;
  user_id: string | null;
  action: string;
  old_value: Json | null;
  new_value: Json | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export async function fetchLeaveTypes(companyId: string): Promise<LeaveTypeRow[]> {
  const { data, error } = await anonSupabase
    .from("leave_types")
    .select("*")
    .eq("company_id", companyId)
    .order("display_order", { ascending: true });
  if (error) throw error;
  return (data || []) as LeaveTypeRow[];
}

export async function fetchLeavePolicies(companyId: string, leaveTypeId?: string): Promise<LeavePolicyRow[]> {
  let q = anonSupabase
    .from("leave_policies")
    .select("*")
    .eq("company_id", companyId)
    .eq("is_active", true)
    .order("effective_from", { ascending: false });
  if (leaveTypeId) q = q.eq("leave_type_id", leaveTypeId);
  const { data, error } = await q;
  if (error) throw error;
  return (data || []) as LeavePolicyRow[];
}

export async function fetchEmployeeLeaveBalances(employeeId: string, companyId: string): Promise<LeaveBalanceRow[]> {
  const { data, error } = await anonSupabase
    .from("employee_leave_balances")
    .select("*")
    .eq("company_id", companyId)
    .eq("employee_id", employeeId)
    .eq("is_active", true);
  if (error) throw error;
  return (data || []) as LeaveBalanceRow[];
}

export async function fetchLeaveApprovals(leaveRequestId: string, companyId: string): Promise<LeaveApprovalRow[]> {
  const { data, error } = await anonSupabase
    .from("leave_approvals")
    .select("*")
    .eq("company_id", companyId)
    .eq("leave_request_id", leaveRequestId)
    .order("level", { ascending: true });
  if (error) throw error;
  return (data || []) as LeaveApprovalRow[];
}

export async function fetchLeaveDocuments(leaveRequestId: string, companyId: string): Promise<LeaveDocumentRow[]> {
  const { data, error } = await anonSupabase
    .from("leave_documents")
    .select("*")
    .eq("company_id", companyId)
    .eq("leave_request_id", leaveRequestId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data || []) as LeaveDocumentRow[];
}

export async function fetchLeaveSettings(companyId: string): Promise<LeaveSettingsRow | null> {
  const { data, error } = await anonSupabase
    .from("leave_settings")
    .select("*")
    .eq("company_id", companyId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return data as LeaveSettingsRow;
}

export async function fetchLeaveAuditLogs(leaveRequestId: string, companyId: string): Promise<LeaveAuditLogRow[]> {
  const { data, error } = await anonSupabase
    .from("leave_audit_logs")
    .select("*")
    .eq("company_id", companyId)
    .eq("leave_request_id", leaveRequestId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data || []) as LeaveAuditLogRow[];
}

export function calculateWorkingDays(start: string, end: string, weekendDays: number[] = [0, 6]): number {
  let count = 0;
  let current = new Date(start + "T00:00:00");
  const endDate = new Date(end + "T00:00:00");
  while (current <= endDate) {
    if (!weekendDays.includes(current.getDay())) count++;
    current = new Date(current.getTime() + 86400000);
  }
  return count;
}

export function canCancelLeave(leaveRequest: LeaveRow, settings: LeaveSettingsRow | null): { allowed: boolean; reason?: string } {
  if (!settings) return { allowed: true };
  if (leaveRequest.status !== "pending") {
    return { allowed: false, reason: "Only pending requests can be cancelled" };
  }
  if (!settings.allow_employee_cancel) {
    return { allowed: false, reason: "Employee cancellation is not allowed by policy" };
  }
  const startDate = new Date(leaveRequest.start_date + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((startDate.getTime() - now.getTime()) / 86400000);
  if (diffDays < settings.cancel_before_start_days) {
    return { allowed: false, reason: `Must cancel at least ${settings.cancel_before_start_days} days before start date` };
  }
  return { allowed: true };
}

export async function cancelLeaveRequest(leaveRequestId: string, companyId: string): Promise<void> {
  const { error } = await anonSupabase
    .from("leave_requests")
    .update({ status: "cancelled" })
    .eq("company_id", companyId)
    .eq("id", leaveRequestId)
    .eq("status", "pending");
  if (error) throw error;
}

export async function fetchHolidaysInRange(
  companyId: string,
  from: string,
  to: string,
): Promise<HolidayInfo[]> {
  const { data, error } = await anonSupabase
    .from("public_holidays")
    .select("id, company_id, holiday_name, holiday_date, country, region, holiday_type, is_recurring, is_working_day, is_active, description")
    .eq("company_id", companyId)
    .eq("is_active", true)
    .gte("holiday_date", from)
    .lte("holiday_date", to)
    .order("holiday_date", { ascending: true });
  if (error) throw error;
  return (data || []) as HolidayInfo[];
}

export function getDaysInPeriod(from: string, to: string): string[] {
  const days: string[] = [];
  const start = new Date(from + "T00:00:00");
  const end = new Date(to + "T00:00:00");
  const cur = new Date(start);
  while (cur <= end) {
    days.push(cur.toISOString().split("T")[0]);
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

export function calculateWorkingDaysInRange(
  from: string,
  to: string,
  weekendDays: number[] = [0, 6],
  holidays: { holiday_date: string; is_working_day: boolean }[] = [],
): { totalDays: number; workingDays: number; holidayCount: number; weekendCount: number } {
  const days = getDaysInPeriod(from, to);
  let workingDays = 0;
  let holidayCount = 0;
  let weekendCount = 0;

  for (const day of days) {
    const date = new Date(day + "T00:00:00");
    const dow = date.getDay();
    const isWeekend = weekendDays.includes(dow);

    const isNonWorkingHoliday = holidays.some(
      (h) => h.holiday_date === day && h.is_working_day === false
    );
    const isWorkingHoliday = holidays.some(
      (h) => h.holiday_date === day && h.is_working_day === true
    );

    if (isNonWorkingHoliday) {
      holidayCount++;
    } else if (isWeekend) {
      weekendCount++;
    } else if (isWorkingHoliday) {
      workingDays++;
      holidayCount++;
    } else {
      workingDays++;
    }
  }

  return {
    totalDays: days.length,
    workingDays,
    holidayCount,
    weekendCount,
  };
}

export function countLeaveDaysInPeriod(
  leave: LeaveRow,
  from: string,
  to: string,
): number {
  const leaveStart = new Date(leave.start_date + "T00:00:00");
  const leaveEnd = new Date(leave.end_date + "T00:00:00");
  const periodStart = new Date(from + "T00:00:00");
  const periodEnd = new Date(to + "T00:00:00");

  // Find overlap: max of starts, min of ends
  const overlapStart = leaveStart > periodStart ? leaveStart : periodStart;
  const overlapEnd = leaveEnd < periodEnd ? leaveEnd : periodEnd;

  if (overlapStart > overlapEnd) return 0;

  // Count working days in the overlap (excluding weekends for half-day precision)
  const allDays = getDaysInPeriod(
    overlapStart.toISOString().split("T")[0],
    overlapEnd.toISOString().split("T")[0]
  );

  // For leave counting, count all calendar days in the overlap
  // Half-day leaves still count as at least partial
  return allDays.length;
}

// ===================== DOCUMENTS =====================
export async function fetchMyDocuments(companyId: string): Promise<DocRow[]> {
  const { data, error } = await anonSupabase
    .from("documents")
    .select("*")
    .eq("company_id", companyId)
    .order("expiry_date", { ascending: true });
  if (error) throw error;
  return (data || []) as DocRow[];
}

// ===================== ANNOUNCEMENTS / NOTIFICATIONS =====================
export async function fetchAnnouncements(companyId: string, limit = 30): Promise<AnnouncementRow[]> {
  const { data, error } = await anonSupabase
    .from("announcements")
    .select("*")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data || []) as AnnouncementRow[];
}

// ===================== PROFILE =====================
export async function fetchEmployeeById(id: string, companyId: string): Promise<EmployeeProfile | null> {
  const { data, error } = await anonSupabase
    .from("employees")
    .select("*")
    .eq("company_id", companyId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    id: data.id,
    name: data.name,
    department: data.department,
    position: data.position,
    email: data.email,
    phone: data.phone,
    joinDate: data.join_date,
    salary: data.salary || 0,
    employee_id: data.employee_id,
    status: data.status,
    photo_url: data.photo_url,
    user_id: data.user_id,
    branch_id: data.branch_id,
    created_at: data.created_at,
  };
}

// Self-service update: only phone, photo_url, and email(optional) are mutable
// by the employee. Salary/department/branch/employee_id/role/status are locked.
export async function updateEmployeeSelfService(
  id: string,
  companyId: string,
  patch: { phone?: string; photo_url?: string | null; email?: string | null }
): Promise<void> {
  const { error } = await anonSupabase
    .from("employees")
    .update({
      phone: patch.phone,
      photo_url: patch.photo_url ?? null,
      email: patch.email ?? null,
    })
    .eq("company_id", companyId)
    .eq("id", id);
  if (error) throw error;
}
