import type {
  AccrualMethod,
  EmployeeCategory,
  EntitlementUnit,
  EmployeeLeaveBalance,
  LeavePolicy,
} from "@/types/leave";

export interface BalanceSettings {
  leaveYearStartMonth: number;
  leaveYearStartDay: number;
  carryForwardEnabled: boolean;
  carryForwardMaxDays: number;
  carryForwardExpiryMonths: number;
  negativeBalanceAllowed: boolean;
  probationPeriodMonths: number;
}

export interface EmployeeInfo {
  id: string;
  companyId: string;
  employeeCategory: EmployeeCategory;
  joinDate: string;
  isProbation: boolean;
  hoursPerWeek?: number;
  standardHoursPerWeek?: number;
}

export interface EntitlementResult {
  entitlementDays: number;
  entitlementUnit: EntitlementUnit;
  accrualMethod: AccrualMethod;
  effectiveFrom: string;
  effectiveTo: string | null;
  proRataFactor: number;
  notes: string;
}

export interface RecalculationResult {
  balance: EmployeeLeaveBalance;
  previousBalance: number;
  newBalance: number;
  accruedDays: number;
  carriedForwardDays: number;
  expiryDate: string | null;
  resetDate: string | null;
}

function getLeaveYearStart(date: Date, month: number, day: number): Date {
  const result = new Date(date.getFullYear(), month - 1, day);
  if (result > date) {
    result.setFullYear(result.getFullYear() - 1);
  }
  return result;
}

function getLeaveYearEnd(date: Date, month: number, day: number): Date {
  const start = getLeaveYearStart(date, month, day);
  const end = new Date(start.getFullYear() + 1, month - 1, day);
  end.setDate(end.getDate() - 1);
  return end;
}

function calculateProRataFactor(
  joinDate: string,
  leaveYearStart: Date,
  leaveYearEnd: Date,
  category: EmployeeCategory
): number {
  const join = new Date(joinDate);
  const yearStart = new Date(leaveYearStart);
  const yearEnd = new Date(leaveYearEnd);

  if (category === "full_time" || category === "permanent") {
    if (join <= yearStart) return 1;
    const totalDays = (yearEnd.getTime() - yearStart.getTime()) / 86400000;
    const remainingDays = (yearEnd.getTime() - join.getTime()) / 86400000;
    return Math.max(0, Math.min(1, remainingDays / totalDays));
  }

  if (category === "part_time") {
    if (join <= yearStart) return 1;
    const totalDays = (yearEnd.getTime() - yearStart.getTime()) / 86400000;
    const remainingDays = (yearEnd.getTime() - join.getTime()) / 86400000;
    return Math.max(0, Math.min(1, remainingDays / totalDays));
  }

  if (category === "probation" || category === "temporary" || category === "contract") {
    if (join <= yearStart) return 1;
    const totalDays = (yearEnd.getTime() - yearStart.getTime()) / 86400000;
    const remainingDays = (yearEnd.getTime() - join.getTime()) / 86400000;
    return Math.max(0, Math.min(1, remainingDays / totalDays));
  }

  if (join <= yearStart) return 1;
  const totalDays = (yearEnd.getTime() - yearStart.getTime()) / 86400000;
  const remainingDays = (yearEnd.getTime() - join.getTime()) / 86400000;
  return Math.max(0, Math.min(1, remainingDays / totalDays));
}

export function calculateEntitlement(
  employee: EmployeeInfo,
  policy: LeavePolicy,
  settings: BalanceSettings
): EntitlementResult {
  const leaveYearStart = getLeaveYearStart(
    new Date(),
    settings.leaveYearStartMonth,
    settings.leaveYearStartDay
  );
  const leaveYearEnd = getLeaveYearEnd(
    new Date(),
    settings.leaveYearStartMonth,
    settings.leaveYearStartDay
  );

  const proRataFactor = calculateProRataFactor(
    employee.joinDate,
    leaveYearStart,
    leaveYearEnd,
    employee.employeeCategory
  );

  let entitlementDays = policy.entitlementDays;

  if (employee.employeeCategory === "part_time" && employee.standardHoursPerWeek) {
    const ratio = employee.hoursPerWeek
      ? employee.hoursPerWeek / employee.standardHoursPerWeek
      : 1;
    entitlementDays = Math.round(policy.entitlementDays * ratio * 10) / 10;
  }

  if (employee.employeeCategory === "probation" && policy.probationPeriodMonths > 0) {
    const joinDate = new Date(employee.joinDate);
    const probationEnd = new Date(joinDate);
    probationEnd.setMonth(probationEnd.getMonth() + policy.probationPeriodMonths);
    if (new Date() < probationEnd) {
      entitlementDays = Math.round(entitlementDays * 0.5 * 10) / 10;
    }
  }

  if (employee.employeeCategory === "temporary" || employee.employeeCategory === "contract") {
    const joinDate = new Date(employee.joinDate);
    const tenureMonths =
      (new Date().getFullYear() - joinDate.getFullYear()) * 12 +
      (new Date().getMonth() - joinDate.getMonth());
    if (tenureMonths < policy.minServiceMonths) {
      entitlementDays = 0;
    }
  }

  entitlementDays = Math.round(entitlementDays * proRataFactor * 10) / 10;

  return {
    entitlementDays,
    entitlementUnit: policy.entitlementUnit,
    accrualMethod: policy.accrualMethod,
    effectiveFrom: leaveYearStart.toISOString().split("T")[0],
    effectiveTo: leaveYearEnd.toISOString().split("T")[0],
    proRataFactor: Math.round(proRataFactor * 100) / 100,
    notes: `Calculated for ${employee.employeeCategory} employee with ${proRataFactor * 100}% pro-rata factor`,
  };
}

export function calculateProRata(
  entitlement: number,
  category: EmployeeCategory,
  joinDate: string,
  settings: BalanceSettings
): number {
  const leaveYearStart = getLeaveYearStart(
    new Date(),
    settings.leaveYearStartMonth,
    settings.leaveYearStartDay
  );
  const leaveYearEnd = getLeaveYearEnd(
    new Date(),
    settings.leaveYearStartMonth,
    settings.leaveYearStartDay
  );

  const factor = calculateProRataFactor(joinDate, leaveYearStart, leaveYearEnd, category);
  return Math.round(entitlement * factor * 10) / 10;
}

export function recalculateBalance(
  balance: EmployeeLeaveBalance,
  settings: BalanceSettings
): RecalculationResult {
  const previousBalance = balance.current_balance;
  const now = new Date();

  let newBalance = balance.current_balance;
  let accruedDays = 0;
  let carriedForwardDays = 0;

  const accrualStart = new Date(balance.accrual_start_date);
  const accrualEnd = new Date(balance.accrual_end_date);

  if (balance.accrual_method === "yearly_front_load") {
    const leaveYearStart = getLeaveYearStart(
      now,
      settings.leaveYearStartMonth,
      settings.leaveYearStartDay
    );
    const leaveYearEnd = getLeaveYearEnd(
      now,
      settings.leaveYearStartMonth,
      settings.leaveYearStartDay
    );

    if (now >= leaveYearStart && now <= leaveYearEnd) {
      if (balance.last_accrual_date) {
        const lastAccrual = new Date(balance.last_accrual_date);
        if (lastAccrual < leaveYearStart) {
          accruedDays = balance.entitlement_days - balance.used_days - balance.carried_forward_days;
          newBalance = balance.entitlement_days - balance.used_days + balance.carried_forward_days;
        }
      } else {
        accruedDays = balance.entitlement_days;
        newBalance = balance.entitlement_days + balance.carried_forward_days - balance.used_days;
      }
    }
  }

  if (balance.accrual_method === "yearly_back_load") {
    const leaveYearStart = getLeaveYearStart(
      now,
      settings.leaveYearStartMonth,
      settings.leaveYearStartDay
    );
    const leaveYearEnd = getLeaveYearEnd(
      now,
      settings.leaveYearStartMonth,
      settings.leaveYearStartDay
    );

    if (now >= leaveYearEnd) {
      accruedDays = balance.entitlement_days - balance.used_days;
      newBalance = Math.max(0, accruedDays + balance.carried_forward_days);
    }
  }

  if (balance.accrual_method === "monthly") {
    const monthlyAccrual = balance.entitlement_days / 12;
    const monthsElapsed =
      (now.getFullYear() - accrualStart.getFullYear()) * 12 +
      (now.getMonth() - accrualStart.getMonth());
    accruedDays = Math.round(monthlyAccrual * monthsElapsed * 10) / 10;
    newBalance = accruedDays - balance.used_days + balance.carried_forward_days;
  }

  if (balance.accrual_method === "per_pay_period") {
    const payPeriodAccrual = balance.entitlement_days / 24;
    const daysSinceStart = (now.getTime() - accrualStart.getTime()) / 86400000;
    const payPeriods = Math.floor(daysSinceStart / 14);
    accruedDays = Math.round(payPeriodAccrual * payPeriods * 10) / 10;
    newBalance = accruedDays - balance.used_days + balance.carried_forward_days;
  }

  if (balance.accrual_method === "prior_year_earnings") {
    const priorYearUsed = balance.used_days;
    const priorYearEntitlement = balance.entitlement_days;
    const earned = priorYearEntitlement - priorYearUsed;
    carriedForwardDays = Math.min(
      earned,
      settings.carryForwardEnabled ? settings.carryForwardMaxDays : 0
    );
    newBalance = carriedForwardDays;
  }

  if (balance.accrual_method === "pro_rata") {
    const factor = calculateProRataFactor(
      balance.accrual_start_date,
      accrualStart,
      accrualEnd,
      "full_time"
    );
    accruedDays = Math.round(balance.entitlement_days * factor * 10) / 10;
    newBalance = accruedDays - balance.used_days + balance.carried_forward_days;
  }

  if (!settings.negativeBalanceAllowed && newBalance < 0) {
    newBalance = 0;
  }

  let expiryDate: string | null = null;
  if (balance.expiry_after_months) {
    const exp = new Date(now);
    exp.setMonth(exp.getMonth() + balance.expiry_after_months);
    expiryDate = exp.toISOString().split("T")[0];
  }

  let resetDate: string | null = null;
  const leaveYearStart = getLeaveYearStart(
    now,
    settings.leaveYearStartMonth,
    settings.leaveYearStartDay
  );
  const nextReset = new Date(leaveYearStart);
  nextReset.setFullYear(nextReset.getFullYear() + 1);
  resetDate = nextReset.toISOString().split("T")[0];

  return {
    balance: {
      ...balance,
      current_balance: Math.round(newBalance * 10) / 10,
      accrued_days: Math.round(accruedDays * 10) / 10,
      carried_forward_days: Math.round(carriedForwardDays * 10) / 10,
      expiry_date: expiryDate ?? balance.expiry_date,
      reset_date: resetDate,
      updated_at: now.toISOString(),
    },
    previousBalance,
    newBalance: Math.round(newBalance * 10) / 10,
    accruedDays: Math.round(accruedDays * 10) / 10,
    carriedForwardDays: Math.round(carriedForwardDays * 10) / 10,
    expiryDate,
    resetDate,
  };
}