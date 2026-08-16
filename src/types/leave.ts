export type AccrualMethod = 'yearly_front_load' | 'yearly_back_load' | 'monthly' | 'per_pay_period' | 'prior_year_earnings' | 'pro_rata';
export type EntitlementUnit = 'working_days' | 'calendar_days';
export type EmployeeCategory = 'full_time' | 'part_time' | 'temporary' | 'contract' | 'probation' | 'casual';
export type LeaveStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'cancelled' | 'expired';
export type ApprovalAction = 'pending' | 'approved' | 'rejected' | 'skipped';
export type HolidayType = 'national' | 'regional' | 'company' | 'religious' | 'floating';

export interface LeaveType {
  id: string;
  company_id: string;
  name: string;
  code: string;
  description?: string;
  color: string;
  icon: string;
  is_paid: boolean;
  is_active: boolean;
  requires_approval: boolean;
  requires_document: boolean;
  max_consecutive_days?: number;
  min_notice_days: number;
  approval_levels: number;
  accrual_enabled: boolean;
  carry_forward_enabled: boolean;
  carry_forward_max_days: number;
  carry_forward_expiry_months: number;
  is_statutory: boolean;
  display_order: number;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface LeavePolicy {
  id: string;
  company_id: string;
  leave_type_id: string;
  country: string;
  region?: string;
  employee_category: EmployeeCategory;
  entitlement_days: number;
  entitlement_unit: EntitlementUnit;
  accrual_method: AccrualMethod;
  accrual_frequency: string;
  accrual_amount: number;
  accrual_cap?: number;
  probation_period_months: number;
  min_service_months: number;
  max_consecutive_days?: number;
  min_notice_days: number;
  carry_forward_enabled: boolean;
  carry_forward_max_days: number;
  carry_forward_expiry_months: number;
  expiry_after_months?: number;
  requires_medical_certificate: boolean;
  certificate_after_days: number;
  paid_percentage: number;
  is_active: boolean;
  effective_from: string;
  effective_to?: string;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface EmployeeLeaveBalance {
  id: string;
  company_id: string;
  employee_id: string;
  leave_type_id: string;
  policy_id?: string;
  entitlement_days: number;
  used_days: number;
  pending_days: number;
  carried_forward_days: number;
  adjusted_days: number;
  current_balance: number;
  accrual_method: AccrualMethod;
  accrual_start_date: string;
  accrual_end_date: string;
  last_accrual_date?: string;
  next_accrual_date?: string;
  expiry_date?: string;
  reset_date?: string;
  is_active: boolean;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface PublicHoliday {
  id: string;
  company_id: string;
  country: string;
  region?: string;
  holiday_name: string;
  holiday_date: string;
  year: number;
  is_recurring: boolean;
  is_working_day: boolean;
  holiday_type: HolidayType;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LeaveApproval {
  id: string;
  company_id: string;
  leave_request_id: string;
  approver_id?: string;
  approver_name: string;
  approver_role: string;
  level: number;
  action: ApprovalAction;
  comments?: string;
  approved_at?: string;
  created_at: string;
  updated_at: string;
}

export interface LeaveDocument {
  id: string;
  company_id: string;
  leave_request_id: string;
  employee_id: string;
  document_type: string;
  file_name: string;
  file_url: string;
  file_size?: number;
  mime_type?: string;
  is_verified: boolean;
  verified_by?: string;
  verified_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface LeaveSettings {
  id: string;
  company_id: string;
  country: string;
  timezone: string;
  weekend_days: number[];
  working_days_per_week: number;
  leave_year_start_month: number;
  leave_year_start_day: number;
  probation_period_months: number;
  carry_forward_enabled: boolean;
  carry_forward_max_months: number;
  auto_approve_threshold_days: number;
  require_manager_approval: boolean;
  require_hr_approval: boolean;
  send_email_notifications: boolean;
  email_from_address?: string;
  email_from_name?: string;
  allow_employee_cancel: boolean;
  cancel_before_start_days: number;
  balance_check_required: boolean;
  negative_balance_allowed: boolean;
  is_active: boolean;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface LeaveRequestWithDetails {
  id: string;
  company_id: string;
  employee_id: string;
  employee_name: string;
  type: string;
  start_date: string;
  end_date: string;
  reason?: string;
  status: LeaveStatus;
  user_id?: string;
  created_at: string;
  updated_at?: string;
  leave_type?: LeaveType;
  policy?: LeavePolicy;
  balance?: EmployeeLeaveBalance;
  approvals?: LeaveApproval[];
  documents?: LeaveDocument[];
  working_days?: number;
  calendar_days?: number;
}

export interface LeaveBalanceSummary {
  leave_type_id: string;
  leave_type_name: string;
  leave_type_code: string;
  color: string;
  icon: string;
  is_paid: boolean;
  entitlement_days: number;
  used_days: number;
  pending_days: number;
  carried_forward_days: number;
  adjusted_days: number;
  current_balance: number;
  accrual_start_date: string;
  accrual_end_date: string;
  next_accrual_date?: string;
  expiry_date?: string;
}

export interface LeaveCalendarEvent {
  id: string;
  employee_id: string;
  employee_name: string;
  department: string;
  leave_type_id: string;
  leave_type_name: string;
  leave_type_code: string;
  color: string;
  start_date: string;
  end_date: string;
  status: LeaveStatus;
  is_team_event: boolean;
}

export interface LeaveReportData {
  total_requests: number;
  pending_requests: number;
  approved_requests: number;
  rejected_requests: number;
  cancelled_requests: number;
  total_days_requested: number;
  total_days_approved: number;
  total_days_rejected: number;
  by_type: Record<string, { count: number; days: number }>;
  by_status: Record<string, { count: number; days: number }>;
  by_department: Record<string, { count: number; days: number }>;
  top_employees: Array<{ employee_id: string; employee_name: string; department: string; days: number }>;
  monthly_trend: Array<{ month: string; requests: number; days: number }>;
}
