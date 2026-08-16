import { anonSupabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type {
  LeaveType,
  LeavePolicy,
  EmployeeLeaveBalance,
  PublicHoliday,
  LeaveRequestWithDetails,
  LeaveApproval,
  LeaveDocument,
  LeaveSettings,
  LeaveReportData,
  LeaveBalanceSummary,
  LeaveCalendarEvent,
  AccrualMethod,
  EntitlementUnit,
  EmployeeCategory,
  HolidayType,
} from "@/types/leave";

type LeaveTypeRow = Database["public"]["Tables"]["leave_types"]["Row"];
type LeavePolicyRow = Database["public"]["Tables"]["leave_policies"]["Row"];
type EmployeeLeaveBalanceRow = Database["public"]["Tables"]["employee_leave_balances"]["Row"];
type PublicHolidayRow = Database["public"]["Tables"]["public_holidays"]["Row"];
type LeaveRequestRow = Database["public"]["Tables"]["leave_requests"]["Row"];
type LeaveApprovalRow = Database["public"]["Tables"]["leave_approvals"]["Row"];
type LeaveDocumentRow = Database["public"]["Tables"]["leave_documents"]["Row"];
type LeaveSettingsRow = Database["public"]["Tables"]["leave_settings"]["Row"];

// ===================== LEAVE TYPES =====================

export async function getLeaveTypes(companyId: string): Promise<LeaveType[]> {
  const { data, error } = await anonSupabase
    .from("leave_types")
    .select("*")
    .eq("company_id", companyId)
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  if (error) throw error;
  return (data ?? []) as LeaveType[];
}

export async function getLeaveTypeById(
  id: string,
  companyId: string
): Promise<LeaveType | null> {
  const { data, error } = await anonSupabase
    .from("leave_types")
    .select("*")
    .eq("id", id)
    .eq("company_id", companyId)
    .maybeSingle();
  if (error) throw error;
  return (data ?? null) as LeaveType | null;
}

export async function createLeaveType(
  input: Omit<LeaveType, "id" | "created_at" | "updated_at">
): Promise<LeaveType> {
  const { data, error } = await anonSupabase
    .from("leave_types")
    .insert(input as LeaveTypeRow)
    .select()
    .single();
  if (error) throw error;
  return data as LeaveType;
}

export async function updateLeaveType(
  id: string,
  companyId: string,
  input: Partial<Omit<LeaveType, "id" | "company_id" | "created_at">>
): Promise<LeaveType> {
  const { data, error } = await anonSupabase
    .from("leave_types")
    .update(input as Partial<LeaveTypeRow>)
    .eq("id", id)
    .eq("company_id", companyId)
    .select()
    .single();
  if (error) throw error;
  return data as LeaveType;
}

export async function deleteLeaveType(
  id: string,
  companyId: string
): Promise<void> {
  const { error } = await anonSupabase
    .from("leave_types")
    .delete()
    .eq("id", id)
    .eq("company_id", companyId);
  if (error) throw error;
}

// ===================== LEAVE POLICIES =====================

export async function getPolicies(
  companyId: string,
  filters?: {
    leaveTypeId?: string;
    country?: string;
    region?: string;
    employeeCategory?: EmployeeCategory;
    isActive?: boolean;
  }
): Promise<LeavePolicy[]> {
  let query = anonSupabase
    .from("leave_policies")
    .select("*, leave_types(name, code)")
    .eq("company_id", companyId);

  if (filters?.leaveTypeId) {
    query = query.eq("leave_type_id", filters.leaveTypeId);
  }
  if (filters?.country) {
    query = query.eq("country", filters.country);
  }
  if (filters?.region) {
    query = query.eq("region", filters.region);
  }
  if (filters?.employeeCategory) {
    query = query.eq("employee_category", filters.employeeCategory);
  }
  if (filters?.isActive !== undefined) {
    query = query.eq("is_active", filters.isActive);
  }

  const { data, error } = await query.order("effective_from", { ascending: false });
  if (error) throw error;
  return (data ?? []) as LeavePolicy[];
}

export async function getPolicyById(
  id: string,
  companyId: string
): Promise<LeavePolicy | null> {
  const { data, error } = await anonSupabase
    .from("leave_policies")
    .select("*")
    .eq("id", id)
    .eq("company_id", companyId)
    .maybeSingle();
  if (error) throw error;
  return (data ?? null) as LeavePolicy | null;
}

export async function createPolicy(
  input: Omit<LeavePolicy, "id" | "created_at" | "updated_at">
): Promise<LeavePolicy> {
  const { data, error } = await anonSupabase
    .from("leave_policies")
    .insert(input as LeavePolicyRow)
    .select()
    .single();
  if (error) throw error;
  return data as LeavePolicy;
}

export async function updatePolicy(
  id: string,
  companyId: string,
  input: Partial<Omit<LeavePolicy, "id" | "company_id" | "created_at">>
): Promise<LeavePolicy> {
  const { data, error } = await anonSupabase
    .from("leave_policies")
    .update(input as Partial<LeavePolicyRow>)
    .eq("id", id)
    .eq("company_id", companyId)
    .select()
    .single();
  if (error) throw error;
  return data as LeavePolicy;
}

export async function deletePolicy(
  id: string,
  companyId: string
): Promise<void> {
  const { error } = await anonSupabase
    .from("leave_policies")
    .delete()
    .eq("id", id)
    .eq("company_id", companyId);
  if (error) throw error;
}

// ===================== EMPLOYEE LEAVE BALANCES =====================

export async function getEmployeeBalances(
  employeeId: string,
  companyId: string
): Promise<EmployeeLeaveBalance[]> {
  const { data, error } = await anonSupabase
    .from("employee_leave_balances")
    .select("*, leave_types(name, code, color, icon)")
    .eq("company_id", companyId)
    .eq("employee_id", employeeId)
    .eq("is_active", true)
    .order("leave_type_id");
  if (error) throw error;
  return (data ?? []) as EmployeeLeaveBalance[];
}

export async function getEmployeeBalance(
  employeeId: string,
  leaveTypeId: string,
  companyId: string
): Promise<EmployeeLeaveBalance | null> {
  const { data, error } = await anonSupabase
    .from("employee_leave_balances")
    .select("*")
    .eq("company_id", companyId)
    .eq("employee_id", employeeId)
    .eq("leave_type_id", leaveTypeId)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  return (data ?? null) as EmployeeLeaveBalance | null;
}

export async function createBalance(
  input: Omit<EmployeeLeaveBalance, "id" | "created_at" | "updated_at">
): Promise<EmployeeLeaveBalance> {
  const { data, error } = await anonSupabase
    .from("employee_leave_balances")
    .insert(input as EmployeeLeaveBalanceRow)
    .select()
    .single();
  if (error) throw error;
  return data as EmployeeLeaveBalance;
}

export async function updateBalance(
  id: string,
  companyId: string,
  input: Partial<Omit<EmployeeLeaveBalance, "id" | "company_id" | "created_at">>
): Promise<EmployeeLeaveBalance> {
  const { data, error } = await anonSupabase
    .from("employee_leave_balances")
    .update(input as Partial<EmployeeLeaveBalanceRow>)
    .eq("id", id)
    .eq("company_id", companyId)
    .select()
    .single();
  if (error) throw error;
  return data as EmployeeLeaveBalance;
}

export async function recalculateAllBalances(
  companyId: string,
  employeeId?: string
): Promise<EmployeeLeaveBalance[]> {
  let query = anonSupabase
    .from("employee_leave_balances")
    .select("*")
    .eq("company_id", companyId)
    .eq("is_active", true);

  if (employeeId) {
    query = query.eq("employee_id", employeeId);
  }

  const { data, error } = await query;
  if (error) throw error;

  const balances = (data ?? []) as EmployeeLeaveBalance[];
  const results: EmployeeLeaveBalance[] = [];

  for (const balance of balances) {
    const { recalculateBalance } = await import("./balanceCalculator");
    const settings = await getLeaveSettings(companyId);
    const result = recalculateBalance(balance, {
      leaveYearStartMonth: settings.leave_year_start_month,
      leaveYearStartDay: settings.leave_year_start_day,
      carryForwardEnabled: settings.carry_forward_enabled,
      carryForwardMaxDays: settings.carry_forward_max_months,
      carryForwardExpiryMonths: settings.carry_forward_max_months,
      negativeBalanceAllowed: settings.negative_balance_allowed,
      probationPeriodMonths: settings.probation_period_months,
    });
    const updated = await updateBalance(
      balance.id,
      companyId,
      {
        current_balance: result.newBalance,
        carried_forward_days: result.carriedForwardDays,
        accrued_days: result.accruedDays,
        reset_date: result.resetDate ?? balance.reset_date,
        expiry_date: result.expiryDate ?? balance.expiry_date,
      }
    );
    results.push(updated);
  }

  return results;
}

// ===================== PUBLIC HOLIDAYS =====================

export async function getHolidays(
  companyId: string,
  year?: number
): Promise<PublicHoliday[]> {
  let query = anonSupabase
    .from("public_holidays")
    .select("*")
    .eq("company_id", companyId)
    .eq("is_active", true)
    .order("holiday_date", { ascending: true });

  if (year) {
    query = query.eq("year", year);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as PublicHoliday[];
}

export async function addHoliday(
  input: Omit<PublicHoliday, "id" | "created_at" | "updated_at">
): Promise<PublicHoliday> {
  const { data, error } = await anonSupabase
    .from("public_holidays")
    .insert(input as PublicHolidayRow)
    .select()
    .single();
  if (error) throw error;
  return data as PublicHoliday;
}

export async function updateHoliday(
  id: string,
  companyId: string,
  input: Partial<Omit<PublicHoliday, "id" | "company_id" | "created_at">>
): Promise<PublicHoliday> {
  const { data, error } = await anonSupabase
    .from("public_holidays")
    .update(input as Partial<PublicHolidayRow>)
    .eq("id", id)
    .eq("company_id", companyId)
    .select()
    .single();
  if (error) throw error;
  return data as PublicHoliday;
}

export async function deleteHoliday(
  id: string,
  companyId: string
): Promise<void> {
  const { error } = await anonSupabase
    .from("public_holidays")
    .delete()
    .eq("id", id)
    .eq("company_id", companyId);
  if (error) throw error;
}

export async function importCountryHolidays(
  companyId: string,
  country: string,
  year: number
): Promise<PublicHoliday[]> {
  const { data: existing, error: fetchError } = await anonSupabase
    .from("public_holidays")
    .select("date")
    .eq("company_id", companyId)
    .eq("country", country)
    .eq("year", year);
  if (fetchError) throw fetchError;

  const existingDates = new Set((existing ?? []).map((h) => h.holiday_date));

  const holidays = await fetchCountryHolidays(country, year);
  const imported: PublicHoliday[] = [];

  for (const holiday of holidays) {
    if (!existingDates.has(holiday.holiday_date)) {
      const { data, error } = await anonSupabase
        .from("public_holidays")
        .insert({
          company_id: companyId,
          country: holiday.country,
          region: holiday.region ?? null,
          holiday_name: holiday.holiday_name,
          holiday_date: holiday.holiday_date,
          year: holiday.year,
          is_recurring: holiday.is_recurring,
          is_working_day: holiday.is_working_day,
          holiday_type: holiday.holiday_type,
          description: holiday.description ?? null,
          is_active: true,
        } as Omit<PublicHolidayRow, "id" | "created_at" | "updated_at">)
        .select()
        .single();
      if (error) throw error;
      imported.push(data as PublicHoliday);
    }
  }

  return imported;
}

async function fetchCountryHolidays(
  country: string,
  year: number
): Promise<
  Array<{
    name: string;
    date: string;
    country: string;
    region?: string;
    year: number;
    is_recurring: boolean;
    is_working_day: boolean;
    holiday_type: HolidayType;
    description?: string;
  }>
> {
  const { data, error } = await anonSupabase
    .from("public_holidays")
    .select("*")
    .eq("country", country)
    .eq("year", year)
    .eq("is_recurring", true);
  if (error) throw error;
  return (data ?? []) as PublicHoliday[];
}

// ===================== LEAVE REQUESTS =====================

export async function getLeaveRequests(
  companyId: string,
  filters?: {
    employeeId?: string;
    status?: string;
    leaveTypeId?: string;
    fromDate?: string;
    toDate?: string;
    page?: number;
    pageSize?: number;
  }
): Promise<{ data: LeaveRequestWithDetails[]; total: number }> {
  let query = anonSupabase
    .from("leave_requests")
    .select("*")
    .eq("company_id", companyId);

  if (filters?.employeeId) {
    query = query.eq("employee_id", filters.employeeId);
  }
  if (filters?.status) {
    query = query.eq("status", filters.status);
  }
  if (filters?.leaveTypeId) {
    query = query.eq("type", filters.leaveTypeId);
  }
  if (filters?.fromDate) {
    query = query.gte("start_date", filters.fromDate);
  }
  if (filters?.toDate) {
    query = query.lte("end_date", filters.toDate);
  }

  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? 20;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(from, to);
  if (error) throw error;

  return {
    data: (data ?? []) as LeaveRequestWithDetails[],
    total: count ?? 0,
  };
}

export async function getLeaveRequestById(
  id: string,
  companyId: string
): Promise<LeaveRequestWithDetails | null> {
  const { data, error } = await anonSupabase
    .from("leave_requests")
    .select("*, leave_types(*)")
    .eq("id", id)
    .eq("company_id", companyId)
    .maybeSingle();
  if (error) throw error;
  return (data ?? null) as LeaveRequestWithDetails | null;
}

async function calculateWorkingDaysForRequest(
  startDate: string,
  endDate: string,
  companyId: string
): Promise<number> {
  if (!startDate || !endDate) return 0;

  const settings = await getLeaveSettings(companyId);
  const weekendDays = settings?.weekend_days || [0, 6];

  const holidays = await getHolidays(companyId);
  const holidayDates = holidays
    .filter((h) => !h.is_working_day)
    .map((h) => h.holiday_date);

  const { calculateWorkingDays } = await import("./workingDaysCalculator");
  return calculateWorkingDays(new Date(startDate), new Date(endDate), {
    weekendDays,
    holidays,
  });
}

export async function checkLeaveOverlap(
  employeeId: string,
  companyId: string,
  startDate: string,
  endDate: string,
  excludeRequestId?: string
): Promise<boolean> {
  let q = anonSupabase
    .from("leave_requests")
    .select("id")
    .eq("company_id", companyId)
    .eq("employee_id", employeeId)
    .in("status", ["pending", "approved"])
    .lte("start_date", endDate)
    .gte("end_date", startDate);

  if (excludeRequestId) {
    q = q.neq("id", excludeRequestId);
  }

  const { data, error } = await q;
  if (error) throw error;
  return (data || []).length > 0;
}

export async function submitLeaveRequest(
  input: Omit<LeaveRequestRow, "id" | "created_at">
): Promise<LeaveRequestWithDetails> {
  const workingDays = await calculateWorkingDaysForRequest(
    input.start_date,
    input.end_date,
    input.company_id
  );

  const { data, error } = await anonSupabase
    .from("leave_requests")
    .insert({
      ...input,
      working_days: workingDays,
      calendar_days: input.end_date && input.start_date
        ? Math.max(1, Math.round((new Date(input.end_date).getTime() - new Date(input.start_date).getTime()) / 86400000) + 1)
        : workingDays,
    })
    .select("*, leave_types(*)")
    .single();

  if (error) throw error;

  const leaveType = (data as any).leave_types;
  const leaveLabel = leaveType?.name || input.type;

  await createLeaveNotification({
    companyId: input.company_id,
    userId: input.employee_id,
    type: "leave_submitted",
    title: "Leave Request Submitted",
    message: `Your ${leaveLabel} request from ${input.start_date} to ${input.end_date} has been submitted for approval.`,
    data: { leave_request_id: data.id, leave_type: input.type, start_date: input.start_date, end_date: input.end_date },
  });

  const { data: adminRoles } = await anonSupabase
    .from("user_roles")
    .select("user_id")
    .eq("company_id", input.company_id)
    .in("role", ["super_admin", "admin", "manager"]);

  const adminIds = (adminRoles || []).map((r) => r.user_id);
  for (const adminId of adminIds) {
    await createLeaveNotification({
      companyId: input.company_id,
      userId: adminId,
      type: "leave_submitted",
      title: "New Leave Request",
      message: `${profile?.display_name || input.employee_name || "Employee"} submitted a ${leaveLabel} request from ${input.start_date} to ${input.end_date}.`,
      data: { leave_request_id: data.id, leave_type: input.type, start_date: input.start_date, end_date: input.end_date, employee_id: input.employee_id },
    });
  }

  return data as LeaveRequestWithDetails;
}

export async function approveLeaveRequest(
  requestId: string,
  companyId: string,
  approverId: string,
  approverName: string,
  approverRole: string,
  level: number,
  comments?: string
): Promise<LeaveApproval> {
  const { data: request, error: requestError } = await anonSupabase
    .from("leave_requests")
    .select("*, leave_types(*)")
    .eq("id", requestId)
    .eq("company_id", companyId)
    .single();

  if (requestError) throw requestError;

  const { data: existingApprovals, error: approvalsError } = await anonSupabase
    .from("leave_approvals")
    .select("*")
    .eq("leave_request_id", requestId)
    .order("level", { ascending: true });

  if (approvalsError) throw approvalsError;

  const leaveType = (request as any).leave_types;
  const requiredLevels = leaveType?.approval_levels || 1;

  const { data: approval, error } = await anonSupabase
    .from("leave_approvals")
    .insert({
      company_id: companyId,
      leave_request_id: requestId,
      approver_id: approverId,
      approver_name: approverName,
      approver_role: approverRole,
      level,
      action: "approved",
      comments: comments ?? null,
      approved_at: new Date().toISOString(),
    } as Omit<Database["public"]["Tables"]["leave_approvals"]["Insert"], "id" | "created_at" | "updated_at">)
    .select()
    .single();

  if (error) throw error;

  const approvedLevels = new Set((existingApprovals || []).map(a => a.level));
  approvedLevels.add(level);

  if (approvedLevels.size >= requiredLevels) {
    await anonSupabase
      .from("leave_requests")
      .update({ status: "approved" })
      .eq("id", requestId)
      .eq("company_id", companyId);
  }

  return approval as LeaveApproval;
}

export async function rejectLeaveRequest(
  requestId: string,
  companyId: string,
  approverId: string,
  approverName: string,
  approverRole: string,
  level: number,
  comments?: string
): Promise<LeaveApproval> {
  await anonSupabase
    .from("leave_requests")
    .update({ status: "rejected" })
    .eq("id", requestId)
    .eq("company_id", companyId);

  const { data, error } = await anonSupabase
    .from("leave_approvals")
    .insert({
      company_id: companyId,
      leave_request_id: requestId,
      approver_id: approverId,
      approver_name: approverName,
      approver_role: approverRole,
      level,
      action: "rejected",
      comments: comments ?? null,
      approved_at: new Date().toISOString(),
    } as Omit<Database["public"]["Tables"]["leave_approvals"]["Insert"], "id" | "created_at" | "updated_at">)
    .select()
    .single();

  if (error) throw error;

  const request = await getLeaveRequestById(requestId, companyId);
  if (request?.employee_id) {
    const { data: emp } = await anonSupabase
      .from("employees")
      .select("user_id")
      .eq("id", request.employee_id)
      .maybeSingle();

    if (emp?.user_id) {
      await createLeaveNotification({
        companyId,
        userId: emp.user_id,
        type: "leave_rejected",
        title: "Leave Request Rejected",
        message: `Your ${request.type} leave from ${request.start_date} to ${request.end_date} has been rejected.`,
        data: { leave_request_id: requestId, status: "rejected" },
      });
    }
  }

  return data as LeaveApproval;
}

export async function cancelLeaveRequest(
  requestId: string,
  companyId: string
): Promise<LeaveRequestWithDetails> {
  const { data, error } = await anonSupabase
    .from("leave_requests")
    .update({ status: "cancelled" })
    .eq("id", requestId)
    .eq("company_id", companyId)
    .select("*, leave_types(*)")
    .single();
  if (error) throw error;
  return data as LeaveRequestWithDetails;
}

// ===================== LEAVE APPROVALS =====================

export async function getLeaveApprovals(
  requestId: string,
  companyId: string
): Promise<LeaveApproval[]> {
  const { data, error } = await anonSupabase
    .from("leave_approvals")
    .select("*")
    .eq("company_id", companyId)
    .eq("leave_request_id", requestId)
    .order("level", { ascending: true });
  if (error) throw error;
  return (data ?? []) as LeaveApproval[];
}

export async function createApproval(
  input: Omit<LeaveApproval, "id" | "created_at" | "updated_at">
): Promise<LeaveApproval> {
  const { data, error } = await anonSupabase
    .from("leave_approvals")
    .insert(input as LeaveApprovalRow)
    .select()
    .single();
  if (error) throw error;
  return data as LeaveApproval;
}

// ===================== LEAVE DOCUMENTS =====================

export async function getLeaveDocuments(
  requestId: string,
  companyId: string
): Promise<LeaveDocument[]> {
  const { data, error } = await anonSupabase
    .from("leave_documents")
    .select("*")
    .eq("company_id", companyId)
    .eq("leave_request_id", requestId);
  if (error) throw error;
  return (data ?? []) as LeaveDocument[];
}

export async function uploadDocument(
  input: Omit<LeaveDocument, "id" | "created_at" | "updated_at">
): Promise<LeaveDocument> {
  const { data, error } = await anonSupabase
    .from("leave_documents")
    .insert(input as LeaveDocumentRow)
    .select()
    .single();
  if (error) throw error;
  return data as LeaveDocument;
}

export async function deleteDocument(
  id: string,
  companyId: string
): Promise<void> {
  const { error } = await anonSupabase
    .from("leave_documents")
    .delete()
    .eq("id", id)
    .eq("company_id", companyId);
  if (error) throw error;
}

// ===================== LEAVE SETTINGS =====================

export async function getLeaveSettings(
  companyId: string
): Promise<LeaveSettings | null> {
  const { data, error } = await anonSupabase
    .from("leave_settings")
    .select("*")
    .eq("company_id", companyId)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  return (data ?? null) as LeaveSettings | null;
}

export async function updateLeaveSettings(
  companyId: string,
  input: Partial<Omit<LeaveSettings, "id" | "company_id" | "created_at" | "updated_at">>
): Promise<LeaveSettings> {
  const { data: existing, error: fetchError } = await anonSupabase
    .from("leave_settings")
    .select("*")
    .eq("company_id", companyId)
    .eq("is_active", true)
    .maybeSingle();
  if (fetchError) throw fetchError;

  if (existing) {
    const { data, error } = await anonSupabase
      .from("leave_settings")
      .update(input as Partial<LeaveSettingsRow>)
      .eq("id", existing.id)
      .select()
      .single();
    if (error) throw error;
    return data as LeaveSettings;
  }

  const { data, error } = await anonSupabase
    .from("leave_settings")
    .insert({
      company_id: companyId,
      ...input,
    } as Omit<LeaveSettingsRow, "id" | "created_at" | "updated_at">)
    .select()
    .single();
  if (error) throw error;
  return data as LeaveSettings;
}

// ===================== REPORTS =====================

export async function getLeaveReport(
  companyId: string,
  filters?: {
    fromDate?: string;
    toDate?: string;
    leaveTypeId?: string;
    department?: string;
  }
): Promise<LeaveReportData> {
  let query = anonSupabase
    .from("leave_requests")
    .select("*")
    .eq("company_id", companyId);

  if (filters?.fromDate) {
    query = query.gte("start_date", filters.fromDate);
  }
  if (filters?.toDate) {
    query = query.lte("end_date", filters.toDate);
  }
  if (filters?.leaveTypeId) {
    query = query.eq("type", filters.leaveTypeId);
  }

  const { data: requests, error } = await query;
  if (error) throw error;

  const rows = (requests ?? []) as LeaveRequestRow[];

  const totalRequests = rows.length;
  const pendingRequests = rows.filter((r) => r.status === "pending").length;
  const approvedRequests = rows.filter((r) => r.status === "approved").length;
  const rejectedRequests = rows.filter((r) => r.status === "rejected").length;
  const cancelledRequests = rows.filter((r) => r.status === "cancelled").length;

  const totalDaysRequested = rows.reduce(
    (sum, r) => sum + (new Date(r.end_date).getTime() - new Date(r.start_date).getTime()) / 86400000 + 1,
    0
  );
  const totalDaysApproved = rows
    .filter((r) => r.status === "approved")
    .reduce(
      (sum, r) => sum + (new Date(r.end_date).getTime() - new Date(r.start_date).getTime()) / 86400000 + 1,
      0
    );
  const totalDaysRejected = rows
    .filter((r) => r.status === "rejected")
    .reduce(
      (sum, r) => sum + (new Date(r.end_date).getTime() - new Date(r.start_date).getTime()) / 86400000 + 1,
      0
    );

  const byType: Record<string, { count: number; days: number }> = {};
  for (const r of rows) {
    if (!byType[r.type]) byType[r.type] = { count: 0, days: 0 };
    byType[r.type].count += 1;
    byType[r.type].days +=
      (new Date(r.end_date).getTime() - new Date(r.start_date).getTime()) / 86400000 + 1;
  }

  const byStatus: Record<string, { count: number; days: number }> = {};
  for (const r of rows) {
    if (!byStatus[r.status]) byStatus[r.status] = { count: 0, days: 0 };
    byStatus[r.status].count += 1;
    byStatus[r.status].days +=
      (new Date(r.end_date).getTime() - new Date(r.start_date).getTime()) / 86400000 + 1;
  }

  const byDepartment: Record<string, { count: number; days: number }> = {};
  for (const r of rows) {
    if (!byDepartment[r.employee_name]) byDepartment[r.employee_name] = { count: 0, days: 0 };
    byDepartment[r.employee_name].count += 1;
    byDepartment[r.employee_name].days +=
      (new Date(r.end_date).getTime() - new Date(r.start_date).getTime()) / 86400000 + 1;
  }

  const topEmployees = Object.entries(byDepartment)
    .sort((a, b) => b[1].days - a[1].days)
    .slice(0, 10)
    .map(([name, stats]) => ({
      employee_id: "",
      employee_name: name,
      department: "",
      days: stats.days,
    }));

  const monthlyTrend: Array<{ month: string; requests: number; days: number }> = [];
  const monthlyMap: Record<string, { requests: number; days: number }> = {};
  for (const r of rows) {
    const month = r.start_date.substring(0, 7);
    if (!monthlyMap[month]) monthlyMap[month] = { requests: 0, days: 0 };
    monthlyMap[month].requests += 1;
    monthlyMap[month].days +=
      (new Date(r.end_date).getTime() - new Date(r.start_date).getTime()) / 86400000 + 1;
  }
  for (const [month, stats] of Object.entries(monthlyMap).sort()) {
    monthlyTrend.push({ month, requests: stats.requests, days: stats.days });
  }

  return {
    total_requests: totalRequests,
    pending_requests: pendingRequests,
    approved_requests: approvedRequests,
    rejected_requests: rejectedRequests,
    cancelled_requests: cancelledRequests,
    total_days_requested: totalDaysRequested,
    total_days_approved: totalDaysApproved,
    total_days_rejected: totalDaysRejected,
    by_type: byType,
    by_status: byStatus,
    by_department: byDepartment,
    top_employees: topEmployees,
    monthly_trend: monthlyTrend,
  };
}

export async function exportLeaveData(
  companyId: string,
  format: "csv" | "xlsx" | "pdf",
  filters?: {
    fromDate?: string;
    toDate?: string;
    leaveTypeId?: string;
  }
): Promise<Blob> {
  const report = await getLeaveReport(companyId, filters);

  if (format === "csv") {
    const headers = [
      "Metric",
      "Value",
    ];
    const rows = [
      ["Total Requests", report.total_requests],
      ["Pending Requests", report.pending_requests],
      ["Approved Requests", report.approved_requests],
      ["Rejected Requests", report.rejected_requests],
      ["Cancelled Requests", report.cancelled_requests],
      ["Total Days Requested", report.total_days_requested],
      ["Total Days Approved", report.total_days_approved],
      ["Total Days Rejected", report.total_days_rejected],
    ];

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    return new Blob([csv], { type: "text/csv" });
  }

  if (format === "pdf") {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text("Leave Report", 14, 15);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 22);

    doc.setFontSize(14);
    doc.text("Summary", 14, 32);
    doc.setFontSize(10);

    const summaryData = [
      ["Total Requests", report.total_requests.toString()],
      ["Pending Requests", report.pending_requests.toString()],
      ["Approved Requests", report.approved_requests.toString()],
      ["Rejected Requests", report.rejected_requests.toString()],
      ["Cancelled Requests", report.cancelled_requests.toString()],
      ["Total Days Requested", report.total_days_requested.toFixed(1)],
      ["Total Days Approved", report.total_days_approved.toFixed(1)],
      ["Total Days Rejected", report.total_days_rejected.toFixed(1)],
    ];

    doc.autoTable({
      startY: 36,
      head: [["Metric", "Value"]],
      body: summaryData,
      theme: "grid",
      headStyles: { fillColor: [59, 130, 246] },
    });

    return doc.output("blob");
  }

  const { write } = await import("xlsx");
  const wsData = [
    ["Metric", "Value"],
    ["Total Requests", report.total_requests],
    ["Pending Requests", report.pending_requests],
    ["Approved Requests", report.approved_requests],
    ["Rejected Requests", report.rejected_requests],
    ["Cancelled Requests", report.cancelled_requests],
    ["Total Days Requested", report.total_days_requested],
    ["Total Days Approved", report.total_days_approved],
    ["Total Days Rejected", report.total_days_rejected],
  ];
  const wb = { Sheets: { data: write.utils.aoa_to_sheet(wsData) }, SheetNames: ["data"] };
  const wbout = write(wb, { type: "array", bookType: "xlsx" });
  return new Blob([wbout], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export async function getLeaveBalanceSummary(
  employeeId: string,
  companyId: string
): Promise<LeaveBalanceSummary[]> {
  const balances = await getEmployeeBalances(employeeId, companyId);
  const leaveTypes = await getLeaveTypes(companyId);
  const typeMap = new Map(leaveTypes.map((t) => [t.id, t]));

  return balances.map((b) => {
    const type = typeMap.get(b.leave_type_id);
    return {
      leave_type_id: b.leave_type_id,
      leave_type_name: type?.name ?? "Unknown",
      leave_type_code: type?.code ?? "",
      color: type?.color ?? "#000000",
      icon: type?.icon ?? "calendar",
      is_paid: type?.is_paid ?? true,
      entitlement_days: b.entitlement_days,
      used_days: b.used_days,
      pending_days: b.pending_days,
      carried_forward_days: b.carried_forward_days,
      adjusted_days: b.adjusted_days,
      current_balance: b.current_balance,
      accrual_start_date: b.accrual_start_date,
      accrual_end_date: b.accrual_end_date,
      next_accrual_date: b.next_accrual_date ?? undefined,
      expiry_date: b.expiry_date ?? undefined,
    };
  });
}

export async function getLeaveCalendarEvents(
  companyId: string,
  fromDate: string,
  toDate: string
): Promise<LeaveCalendarEvent[]> {
  const { data, error } = await anonSupabase
    .from("leave_requests")
    .select("*, leave_types(name, code, color, icon)")
    .eq("company_id", companyId)
    .gte("start_date", fromDate)
    .lte("end_date", toDate)
    .in("status", ["approved", "pending"]);
  if (error) throw error;

  const requests = (data ?? []) as LeaveRequestRow[];
  return requests.map((r) => ({
    id: r.id,
    employee_id: r.employee_id,
    employee_name: r.employee_name,
    department: "",
    leave_type_id: r.type,
    leave_type_name: r.leave_types?.name ?? r.type,
    leave_type_code: r.leave_types?.code ?? r.type,
    color: r.leave_types?.color ?? "#000000",
    start_date: r.start_date,
    end_date: r.end_date,
    status: r.status as LeaveRequestWithDetails["status"],
    is_team_event: false,
  }));
}

// ===================== DOCUMENTS =====================

export async function uploadLeaveDocument(
  companyId: string,
  leaveRequestId: string,
  employeeId: string,
  file: File
): Promise<LeaveDocument> {
  const filePath = `${companyId}/${leaveRequestId}/${Date.now()}_${file.name}`;
  const { error: uploadError } = await anonSupabase.storage.from("leave-documents").upload(filePath, file);
  if (uploadError) throw uploadError;

  const { data, error } = await anonSupabase
    .from("leave_documents")
    .insert({
      company_id: companyId,
      leave_request_id: leaveRequestId,
      employee_id: employeeId,
      document_type: "supporting",
      file_name: file.name,
      file_url: filePath,
      file_size: file.size,
      mime_type: file.type,
    })
    .select()
    .single();

  if (error) throw error;
  return data as LeaveDocument;
}

// ===================== NOTIFICATIONS =====================

export async function createLeaveNotification(input: {
  companyId: string;
  userId: string;
  type: "leave_submitted" | "leave_approved" | "leave_rejected" | "leave_cancelled";
  title: string;
  message: string;
  data?: Record<string, any>;
}): Promise<void> {
  const { error } = await anonSupabase.from("notifications").insert({
    company_id: input.companyId,
    employee_id: input.userId,
    type: input.type,
    title: input.title,
    message: input.message,
    channel: "in_app",
    data: input.data || {},
  });

  if (error) throw error;

  const { data: prefs } = await anonSupabase
    .from("notification_preferences")
    .select("*")
    .eq("user_id", input.userId)
    .eq("company_id", input.companyId)
    .maybeSingle();

  const preferences = prefs || {
    email_enabled: true,
    sms_enabled: false,
    whatsapp_enabled: false,
    in_app_enabled: true,
    leave_submitted: true,
    leave_approved: true,
    leave_rejected: true,
    leave_cancelled: true,
    policy_updated: true,
    balance_expiring: true,
  };

  const notificationKey = input.type as keyof typeof preferences;
  const shouldSendEmail = preferences.email_enabled && preferences[notificationKey];
  const shouldSendSms = preferences.sms_enabled && preferences[notificationKey];

  if (shouldSendEmail) {
    try {
      const { sendLeaveEmailNotification } = await import("@/lib/notifications/emailService");
      await sendLeaveEmailNotification({
        companyId: input.companyId,
        userId: input.userId,
        type: input.type,
        employeeName: input.data?.employee_name || "Employee",
        leaveType: input.data?.leave_type || "Leave",
        startDate: input.data?.start_date || "",
        endDate: input.data?.end_date || "",
        status: input.type.replace("leave_", ""),
        comment: input.data?.comment,
      });
    } catch (emailError) {
      console.error("Failed to send email notification:", emailError);
    }
  }

  if (shouldSendSms) {
    try {
      const { sendLeaveSmsNotification } = await import("@/lib/notifications/smsService");
      await sendLeaveSmsNotification({
        companyId: input.companyId,
        userId: input.userId,
        type: input.type,
        employeeName: input.data?.employee_name || "Employee",
        leaveType: input.data?.leave_type || "Leave",
        startDate: input.data?.start_date || "",
        endDate: input.data?.end_date || "",
        status: input.type.replace("leave_", ""),
        comment: input.data?.comment,
      });
    } catch (smsError) {
      console.error("Failed to send SMS notification:", smsError);
    }
  }
}
