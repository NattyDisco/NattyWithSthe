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
