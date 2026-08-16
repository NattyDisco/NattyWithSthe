-- Add Lesotho labour law compliant leave settings columns
-- This migration adds comprehensive settings aligned with Lesotho Labour Code

ALTER TABLE public.leave_settings 
  ADD COLUMN IF NOT EXISTS max_hours_per_day integer NOT NULL DEFAULT 8,
  ADD COLUMN IF NOT EXISTS max_hours_per_week integer NOT NULL DEFAULT 45,
  ADD COLUMN IF NOT EXISTS overtime_weekday_multiplier numeric NOT NULL DEFAULT 1.5,
  ADD COLUMN IF NOT EXISTS overtime_sunday_multiplier numeric NOT NULL DEFAULT 2.0,
  ADD COLUMN IF NOT EXISTS overtime_holiday_multiplier numeric NOT NULL DEFAULT 2.5,
  ADD COLUMN IF NOT EXISTS annual_leave_entitlement_days integer NOT NULL DEFAULT 21,
  ADD COLUMN IF NOT EXISTS annual_leave_min_service_months integer NOT NULL DEFAULT 6,
  ADD COLUMN IF NOT EXISTS sick_leave_paid_days integer NOT NULL DEFAULT 9,
  ADD COLUMN IF NOT EXISTS sick_leave_unpaid_days integer NOT NULL DEFAULT 14,
  ADD COLUMN IF NOT EXISTS sick_leave_certificate_after_days integer NOT NULL DEFAULT 2,
  ADD COLUMN IF NOT EXISTS maternity_leave_days integer NOT NULL DEFAULT 90,
  ADD COLUMN IF NOT EXISTS maternity_leave_paid_percentage integer NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS paternity_leave_days integer NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS family_responsibility_leave_days integer NOT NULL DEFAULT 4,
  ADD COLUMN IF NOT EXISTS max_consecutive_leave_days integer NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS leave_application_min_days integer NOT NULL DEFAULT 7,
  ADD COLUMN IF NOT EXISTS carry_forward_max_days integer NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS notice_period_probation_weeks integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS notice_period_after_probation_weeks integer NOT NULL DEFAULT 2,
  ADD COLUMN IF NOT EXISTS notice_period_after_1_year_weeks integer NOT NULL DEFAULT 4,
  ADD COLUMN IF NOT EXISTS rest_period_hours integer NOT NULL DEFAULT 11,
  ADD COLUMN IF NOT EXISTS rest_days_per_week integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS public_holiday_working_compensation_multiplier numeric NOT NULL DEFAULT 2.5,
  ADD COLUMN IF NOT EXISTS accrual_method text NOT NULL DEFAULT 'yearly_front_load',
  ADD COLUMN IF NOT EXISTS accrual_frequency text NOT NULL DEFAULT 'yearly';

-- Add comments for documentation
COMMENT ON COLUMN public.leave_settings.max_hours_per_day IS 'Maximum working hours per day (Lesotho standard: 8)';
COMMENT ON COLUMN public.leave_settings.max_hours_per_week IS 'Maximum working hours per week including overtime (Lesotho standard: 45)';
COMMENT ON COLUMN public.leave_settings.overtime_weekday_multiplier IS 'Overtime pay multiplier for weekday overtime (Lesotho standard: 1.5x)';
COMMENT ON COLUMN public.leave_settings.overtime_sunday_multiplier IS 'Overtime pay multiplier for Sunday work (Lesotho standard: 2.0x)';
COMMENT ON COLUMN public.leave_settings.overtime_holiday_multiplier IS 'Overtime pay multiplier for public holiday work (Lesotho standard: 2.5x)';
COMMENT ON COLUMN public.leave_settings.annual_leave_entitlement_days IS 'Annual leave entitlement in working days (Lesotho standard: 21)';
COMMENT ON COLUMN public.leave_settings.annual_leave_min_service_months IS 'Minimum service months before annual leave entitlement (Lesotho standard: 6)';
COMMENT ON COLUMN public.leave_settings.sick_leave_paid_days IS 'Paid sick leave days per year (Lesotho standard: 9)';
COMMENT ON COLUMN public.leave_settings.sick_leave_unpaid_days IS 'Unpaid sick leave days per year (Lesotho standard: 14)';
COMMENT ON COLUMN public.leave_settings.sick_leave_certificate_after_days IS 'Medical certificate required after this many sick days (Lesotho standard: 2)';
COMMENT ON COLUMN public.leave_settings.maternity_leave_days IS 'Maternity leave duration in days (Lesotho standard: 90/12 weeks)';
COMMENT ON COLUMN public.leave_settings.maternity_leave_paid_percentage IS 'Percentage of salary paid during maternity leave (Lesotho standard: 100%)';
COMMENT ON COLUMN public.leave_settings.paternity_leave_days IS 'Paternity leave duration in days (Lesotho standard: 5)';
COMMENT ON COLUMN public.leave_settings.family_responsibility_leave_days IS 'Family responsibility leave days per year (Lesotho standard: 4)';
COMMENT ON COLUMN public.leave_settings.max_consecutive_leave_days IS 'Maximum consecutive leave days allowed';
COMMENT ON COLUMN public.leave_settings.leave_application_min_days IS 'Minimum days notice for leave application (Lesotho standard: 7)';
COMMENT ON COLUMN public.leave_settings.carry_forward_max_days IS 'Maximum leave days that can be carried forward (Lesotho standard: 5)';
COMMENT ON COLUMN public.leave_settings.notice_period_probation_weeks IS 'Notice period during probation in weeks (Lesotho standard: 1)';
COMMENT ON COLUMN public.leave_settings.notice_period_after_probation_weeks IS 'Notice period after probation in weeks (Lesotho standard: 2)';
COMMENT ON COLUMN public.leave_settings.notice_period_after_1_year_weeks IS 'Notice period after 1 year employment in weeks (Lesotho standard: 4)';
COMMENT ON COLUMN public.leave_settings.rest_period_hours IS 'Minimum consecutive rest hours between shifts (Lesotho standard: 11)';
COMMENT ON COLUMN public.leave_settings.rest_days_per_week IS 'Minimum rest days per week (Lesotho standard: 1)';
COMMENT ON COLUMN public.leave_settings.public_holiday_working_compensation_multiplier IS 'Compensation multiplier for working on public holiday (Lesotho standard: 2.5x)';
COMMENT ON COLUMN public.leave_settings.accrual_method IS 'Leave accrual method: yearly_front_load, yearly_back_load, monthly, pro_rata';
COMMENT ON COLUMN public.leave_settings.accrual_frequency IS 'Leave accrual frequency: yearly, monthly, biweekly, weekly';
