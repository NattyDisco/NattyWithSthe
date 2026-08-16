import { anonSupabase } from "@/integrations/supabase/client";
import type {
  LeavePolicy,
  LeaveRequestWithDetails,
  EmployeeLeaveBalance,
  WorkingDaysSettings,
} from "@/types/leave";

export interface Employee {
  id: string;
  companyId: string;
  country: string;
  region?: string;
  employeeCategory: string;
  joinDate: string;
  isProbation: boolean;
  hoursPerWeek?: number;
  standardHoursPerWeek?: number;
  name: string;
  department?: string;
  position?: string;
}

export interface LeaveRequestInput {
  employeeId: string;
  companyId: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  reason?: string;
  workingDays?: number;
  halfDays?: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface PolicyFilter {
  companyId: string;
  leaveTypeId?: string;
  country?: string;
  region?: string;
  employeeCategory?: string;
  isActive?: boolean;
}

export interface PolicyOverride {
  id: string;
  companyId: string;
  employeeId: string;
  leaveTypeId: string;
  policyId?: string;
  overrideEntitlementDays?: number;
  overrideAccrualMethod?: string;
  overrideAccrualAmount?: number;
  overrideCarryForwardEnabled?: boolean;
  overrideCarryForwardMaxDays?: number;
  reason: string;
  approvedBy: string;
  approvedAt: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export async function resolvePolicy(
  employee: Employee,
  leaveTypeId: string,
  companyId: string
): Promise<LeavePolicy | null> {
  const { data, error } = await anonSupabase
    .from("leave_policies")
    .select("*")
    .eq("company_id", companyId)
    .eq("leave_type_id", leaveTypeId)
    .eq("country", employee.country)
    .eq("employee_category", employee.employeeCategory)
    .eq("is_active", true)
    .lte("effective_from", new Date().toISOString().split("T")[0])
    .or(`effective_to.is.null,effective_to.gte.${new Date().toISOString().split("T")[0]}`)
    .order("effective_from", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return data as LeavePolicy;
}

export async function getApplicablePolicies(
  companyId: string,
  filters: PolicyFilter
): Promise<LeavePolicy[]> {
  let query = anonSupabase
    .from("leave_policies")
    .select("*")
    .eq("company_id", companyId)
    .eq("is_active", true);

  if (filters.leaveTypeId) {
    query = query.eq("leave_type_id", filters.leaveTypeId);
  }
  if (filters.country) {
    query = query.eq("country", filters.country);
  }
  if (filters.region) {
    query = query.eq("region", filters.region);
  }
  if (filters.employeeCategory) {
    query = query.eq("employee_category", filters.employeeCategory);
  }

  const { data, error } = await query.order("effective_from", { ascending: false });
  if (error) throw error;
  return (data ?? []) as LeavePolicy[];
}

export async function validateLeaveRequest(
  request: LeaveRequestInput,
  policy: LeavePolicy | null,
  balance: EmployeeLeaveBalance | null,
  settings: WorkingDaysSettings
): Promise<ValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!policy) {
    errors.push("No applicable leave policy found for this employee and leave type.");
    return { valid: false, errors, warnings };
  }

  if (!balance || balance.current_balance <= 0) {
    errors.push("Insufficient leave balance.");
    return { valid: false, errors, warnings };
  }

  const startDate = new Date(request.startDate);
  const endDate = new Date(request.endDate);

  if (endDate < startDate) {
    errors.push("End date must be after start date.");
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (startDate < today && !settings.halfDayDates?.includes(request.startDate)) {
    errors.push("Start date cannot be in the past.");
  }

  const minNoticeDays = policy.min_notice_days ?? 0;
  if (minNoticeDays > 0) {
    const noticeStart = new Date(today);
    noticeStart.setDate(noticeStart.getDate() + minNoticeDays);
    if (startDate < noticeStart) {
      warnings.push(`Minimum notice period of ${minNoticeDays} days applies.`);
    }
  }

  if (policy.max_consecutive_days) {
    const dayCount = (endDate.getTime() - startDate.getTime()) / 86400000 + 1;
    if (dayCount > policy.max_consecutive_days) {
      errors.push(`Maximum consecutive days allowed is ${policy.max_consecutive_days}.`);
    }
  }

  if (policy.requires_medical_certificate && policy.certificate_after_days > 0) {
    const dayCount = (endDate.getTime() - startDate.getTime()) / 86400000 + 1;
    if (dayCount >= policy.certificate_after_days) {
      warnings.push("Medical certificate required for this duration.");
    }
  }

  if (balance.current_balance < request.workingDays) {
    errors.push(`Insufficient balance. Requested: ${request.workingDays} days, Available: ${balance.current_balance} days.`);
  }

  if (policy.paid_percentage < 100) {
    warnings.push(`This leave type is ${policy.paid_percentage}% paid.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

export async function getPolicyOverrides(
  employeeId: string,
  companyId: string
): Promise<PolicyOverride[]> {
  const { data, error } = await anonSupabase
    .from("policy_overrides")
    .select("*")
    .eq("company_id", companyId)
    .eq("employee_id", employeeId)
    .eq("is_active", true);
  if (error) throw error;
  return (data ?? []) as PolicyOverride[];
}