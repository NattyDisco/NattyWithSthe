-- ============================================================
-- GLOBAL LEAVE MANAGEMENT SYSTEM
-- Multi-country, multi-company, configurable leave policies
-- ============================================================

-- ============================================================
-- 1. LEAVE TYPES (Company-configurable)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.leave_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text NOT NULL,
  description text,
  color text NOT NULL DEFAULT '#3b82f6',
  icon text NOT NULL DEFAULT 'CalendarDays',
  is_paid boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  requires_approval boolean NOT NULL DEFAULT true,
  requires_document boolean NOT NULL DEFAULT false,
  max_consecutive_days integer,
  min_notice_days integer DEFAULT 1,
  approval_levels integer NOT NULL DEFAULT 1,
  accrual_enabled boolean NOT NULL DEFAULT true,
  carry_forward_enabled boolean NOT NULL DEFAULT false,
  carry_forward_max_days integer DEFAULT 0,
  carry_forward_expiry_months integer DEFAULT 12,
  is_statutory boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(company_id, code)
);

CREATE INDEX IF NOT EXISTS idx_leave_types_company ON public.leave_types(company_id, is_active, display_order);

-- ============================================================
-- 2. LEAVE POLICIES (Per-country, per-type rules)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.leave_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  leave_type_id uuid NOT NULL REFERENCES public.leave_types(id) ON DELETE CASCADE,
  country text NOT NULL DEFAULT 'Lesotho',
  region text,
  employee_category text NOT NULL DEFAULT 'full_time',
  entitlement_days numeric NOT NULL DEFAULT 0,
  entitlement_unit text NOT NULL DEFAULT 'working_days',
  accrual_method text NOT NULL DEFAULT 'yearly_front_load',
  accrual_frequency text NOT NULL DEFAULT 'yearly',
  accrual_amount numeric NOT NULL DEFAULT 0,
  accrual_cap numeric,
  probation_period_months integer DEFAULT 0,
  min_service_months integer DEFAULT 0,
  max_consecutive_days integer,
  min_notice_days integer DEFAULT 1,
  carry_forward_enabled boolean NOT NULL DEFAULT false,
  carry_forward_max_days numeric DEFAULT 0,
  carry_forward_expiry_months integer DEFAULT 12,
  expiry_after_months integer,
  requires_medical_certificate boolean NOT NULL DEFAULT false,
  certificate_after_days integer DEFAULT 3,
  paid_percentage numeric NOT NULL DEFAULT 100,
  is_active boolean NOT NULL DEFAULT true,
  effective_from date NOT NULL DEFAULT now(),
  effective_to date,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(company_id, leave_type_id, country, region, employee_category)
);

CREATE INDEX IF NOT EXISTS idx_leave_policies_company ON public.leave_policies(company_id, is_active, country);

-- ============================================================
-- 3. EMPLOYEE LEAVE BALANCES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.employee_leave_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  leave_type_id uuid NOT NULL REFERENCES public.leave_types(id) ON DELETE CASCADE,
  policy_id uuid REFERENCES public.leave_policies(id) ON DELETE SET NULL,
  entitlement_days numeric NOT NULL DEFAULT 0,
  used_days numeric NOT NULL DEFAULT 0,
  pending_days numeric NOT NULL DEFAULT 0,
  carried_forward_days numeric NOT NULL DEFAULT 0,
  adjusted_days numeric NOT NULL DEFAULT 0,
  current_balance numeric NOT NULL DEFAULT 0,
  accrual_method text NOT NULL DEFAULT 'yearly_front_load',
  accrual_start_date date NOT NULL DEFAULT now(),
  accrual_end_date date NOT NULL DEFAULT now(),
  last_accrual_date date,
  next_accrual_date date,
  expiry_date date,
  reset_date date,
  is_active boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(company_id, employee_id, leave_type_id)
);

CREATE INDEX IF NOT EXISTS idx_employee_leave_balances_employee ON public.employee_leave_balances(company_id, employee_id, is_active);

-- ============================================================
-- 4. PUBLIC HOLIDAYS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.public_holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  country text NOT NULL,
  region text,
  name text NOT NULL,
  date date NOT NULL,
  year integer NOT NULL,
  is_recurring boolean NOT NULL DEFAULT false,
  is_working_day boolean NOT NULL DEFAULT false,
  holiday_type text NOT NULL DEFAULT 'national',
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_public_holidays_company ON public.public_holidays(company_id, country, year, date);

-- ============================================================
-- 5. LEAVE REQUEST APPROVALS (Multi-level workflow)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.leave_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  leave_request_id uuid NOT NULL REFERENCES public.leave_requests(id) ON DELETE CASCADE,
  approver_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  approver_name text,
  approver_role text NOT NULL DEFAULT 'manager',
  level integer NOT NULL DEFAULT 1,
  action text NOT NULL DEFAULT 'pending' CHECK (action IN ('pending', 'approved', 'rejected', 'skipped')),
  comments text,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leave_approvals_request ON public.leave_approvals(leave_request_id, level);

-- ============================================================
-- 6. LEAVE DOCUMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.leave_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  leave_request_id uuid NOT NULL REFERENCES public.leave_requests(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  document_type text NOT NULL,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_size integer,
  mime_type text,
  is_verified boolean NOT NULL DEFAULT false,
  verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leave_documents_request ON public.leave_documents(leave_request_id);

-- ============================================================
-- 7. LEAVE SETTINGS (Company-level configuration)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.leave_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  country text NOT NULL DEFAULT 'Lesotho',
  timezone text NOT NULL DEFAULT 'Africa/Maseru',
  weekend_days integer[] NOT NULL DEFAULT '{0,6}',
  working_days_per_week integer NOT NULL DEFAULT 5,
  leave_year_start_month integer NOT NULL DEFAULT 1,
  leave_year_start_day integer NOT NULL DEFAULT 1,
  probation_period_months integer NOT NULL DEFAULT 3,
  carry_forward_enabled boolean NOT NULL DEFAULT false,
  carry_forward_max_months integer DEFAULT 12,
  auto_approve_threshold_days integer DEFAULT 0,
  require_manager_approval boolean NOT NULL DEFAULT true,
  require_hr_approval boolean NOT NULL DEFAULT false,
  send_email_notifications boolean NOT NULL DEFAULT true,
  email_from_address text,
  email_from_name text,
  allow_employee_cancel boolean NOT NULL DEFAULT true,
  cancel_before_start_days integer DEFAULT 1,
  balance_check_required boolean NOT NULL DEFAULT true,
  negative_balance_allowed boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(company_id)
);

CREATE INDEX IF NOT EXISTS idx_leave_settings_company ON public.leave_settings(company_id);

-- ============================================================
-- 8. LEAVE AUDIT LOG
-- ============================================================
CREATE TABLE IF NOT EXISTS public.leave_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  leave_request_id uuid REFERENCES public.leave_requests(id) ON DELETE SET NULL,
  employee_id uuid REFERENCES public.employees(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  old_value jsonb,
  new_value jsonb,
  comments text,
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leave_audit_logs_request ON public.leave_audit_logs(leave_request_id);
CREATE INDEX IF NOT EXISTS idx_leave_audit_logs_employee ON public.leave_audit_logs(company_id, employee_id, created_at);

-- ============================================================
-- 9. TRIGGERS
-- ============================================================
CREATE TRIGGER update_leave_types_updated_at
  BEFORE UPDATE ON public.leave_types
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_leave_policies_updated_at
  BEFORE UPDATE ON public.leave_policies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_employee_leave_balances_updated_at
  BEFORE UPDATE ON public.employee_leave_balances
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_leave_approvals_updated_at
  BEFORE UPDATE ON public.leave_approvals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_leave_documents_updated_at
  BEFORE UPDATE ON public.leave_documents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_leave_settings_updated_at
  BEFORE UPDATE ON public.leave_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- 10. ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.leave_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_leave_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_audit_logs ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DO $$
DECLARE
  tbl text;
  pol text;
BEGIN
  FOR tbl IN VALUES
    ('leave_types'),('leave_policies'),('employee_leave_balances'),
    ('public_holidays'),('leave_approvals'),('leave_documents'),
    ('leave_settings'),('leave_audit_logs')
  LOOP
    FOR pol IN VALUES ('read_policy'), ('write_policy')
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol, tbl);
    END LOOP;
  END LOOP;
END $$;

-- Apply policies
CREATE POLICY read_policy ON public.leave_types
  FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id());

CREATE POLICY write_policy ON public.leave_types
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

CREATE POLICY read_policy ON public.leave_policies
  FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id());

CREATE POLICY write_policy ON public.leave_policies
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

CREATE POLICY read_policy ON public.employee_leave_balances
  FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id());

CREATE POLICY write_policy ON public.employee_leave_balances
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

CREATE POLICY read_policy ON public.public_holidays
  FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id());

CREATE POLICY write_policy ON public.public_holidays
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

CREATE POLICY read_policy ON public.leave_approvals
  FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id());

CREATE POLICY write_policy ON public.leave_approvals
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

CREATE POLICY read_policy ON public.leave_documents
  FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id());

CREATE POLICY write_policy ON public.leave_documents
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

CREATE POLICY read_policy ON public.leave_settings
  FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id());

CREATE POLICY write_policy ON public.leave_settings
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

CREATE POLICY read_policy ON public.leave_audit_logs
  FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id());

CREATE POLICY write_policy ON public.leave_audit_logs
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

-- ============================================================
-- 11. GRANTS
-- ============================================================
GRANT ALL ON public.leave_types TO service_role;
GRANT ALL ON public.leave_policies TO service_role;
GRANT ALL ON public.employee_leave_balances TO service_role;
GRANT ALL ON public.public_holidays TO service_role;
GRANT ALL ON public.leave_approvals TO service_role;
GRANT ALL ON public.leave_documents TO service_role;
GRANT ALL ON public.leave_settings TO service_role;
GRANT ALL ON public.leave_audit_logs TO service_role;

-- ============================================================
-- 12. HELPER FUNCTIONS
-- ============================================================

-- Get leave settings for a company
CREATE OR REPLACE FUNCTION public.get_leave_settings(p_company_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(row_to_json(ls)::jsonb, '{}'::jsonb)
  FROM public.leave_settings ls
  WHERE ls.company_id = p_company_id AND ls.is_active = true
  LIMIT 1;
$$;

-- Get employee leave balances
CREATE OR REPLACE FUNCTION public.get_employee_leave_balances(p_employee_id uuid, p_company_id uuid)
RETURNS TABLE (
  leave_type_id uuid,
  leave_type_name text,
  leave_type_code text,
  entitlement_days numeric,
  used_days numeric,
  pending_days numeric,
  carried_forward_days numeric,
  current_balance numeric,
  accrual_start_date date,
  accrual_end_date date,
  next_accrual_date date,
  expiry_date date
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    lt.id as leave_type_id,
    lt.name as leave_type_name,
    lt.code as leave_type_code,
    elb.entitlement_days,
    elb.used_days,
    elb.pending_days,
    elb.carried_forward_days,
    elb.current_balance,
    elb.accrual_start_date,
    elb.accrual_end_date,
    elb.next_accrual_date,
    elb.expiry_date
  FROM public.employee_leave_balances elb
  JOIN public.leave_types lt ON lt.id = elb.leave_type_id
  WHERE elb.employee_id = p_employee_id
    AND elb.company_id = p_company_id
    AND elb.is_active = true
    AND lt.is_active = true
  ORDER BY lt.display_order, lt.name;
$$;

-- Calculate working days between two dates (excludes weekends and holidays)
CREATE OR REPLACE FUNCTION public.calculate_working_days(
  p_start_date date,
  p_end_date date,
  p_weekend_days integer[] DEFAULT '{0,6}',
  p_holiday_dates date[] DEFAULT '{}'::date[]
)
RETURNS integer
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_date date;
  v_count integer := 0;
  v_dow integer;
BEGIN
  IF p_start_date > p_end_date THEN
    RETURN 0;
  END IF;

  v_date := p_start_date;
  WHILE v_date <= p_end_date LOOP
    v_dow := EXTRACT(DOW FROM v_date)::integer;
    IF v_dow NOT IN (p_weekend_days::integer[]) AND v_date NOT IN (p_holiday_dates::date[]) THEN
      v_count := v_count + 1;
    END IF;
    v_date := v_date + INTERVAL '1 day';
  END LOOP;

  RETURN v_count;
END;
$$;
