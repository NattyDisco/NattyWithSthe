-- ============================================================
-- GLOBAL LEAVE MANAGEMENT MODULE
-- Production-ready, idempotent SQL for Supabase PostgreSQL
-- ============================================================

-- ============================================================
-- 1. HELPER FUNCTIONS
-- ============================================================

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public, auth;

CREATE OR REPLACE FUNCTION public.get_current_company_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT company_id FROM public.user_roles
  WHERE user_id = auth.uid()
    AND role IN ('super_admin', 'admin', 'manager', 'employee')
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.can_write_company(p_company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND company_id = p_company_id
      AND role IN ('super_admin', 'admin', 'manager')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_global_owner()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = auth.uid()
      AND lower(email) = 'ndabanattyhlojeng@gmail.com'
  );
$$;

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

-- ============================================================
-- 2. TABLES
-- ============================================================

-- 2.1 leave_types
CREATE TABLE IF NOT EXISTS public.leave_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text NOT NULL,
  description text,
  color text NOT NULL DEFAULT '#3b82f6',
  icon text NOT NULL DEFAULT 'CalendarDays',
  paid_leave boolean NOT NULL DEFAULT true,
  requires_document boolean NOT NULL DEFAULT false,
  default_days_allowed integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  requires_approval boolean NOT NULL DEFAULT true,
  min_notice_days integer NOT NULL DEFAULT 1,
  approval_levels integer NOT NULL DEFAULT 1,
  carry_forward_enabled boolean NOT NULL DEFAULT false,
  carry_forward_max_days integer NOT NULL DEFAULT 0,
  carry_forward_expiry_months integer NOT NULL DEFAULT 12,
  is_statutory boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(company_id, code)
);

ALTER TABLE public.leave_types ADD COLUMN IF NOT EXISTS code text;
ALTER TABLE public.leave_types ADD COLUMN IF NOT EXISTS color text DEFAULT '#3b82f6';
ALTER TABLE public.leave_types ADD COLUMN IF NOT EXISTS icon text DEFAULT 'CalendarDays';
ALTER TABLE public.leave_types ADD COLUMN IF NOT EXISTS requires_approval boolean DEFAULT true;
ALTER TABLE public.leave_types ADD COLUMN IF NOT EXISTS min_notice_days integer DEFAULT 1;
ALTER TABLE public.leave_types ADD COLUMN IF NOT EXISTS approval_levels integer DEFAULT 1;
ALTER TABLE public.leave_types ADD COLUMN IF NOT EXISTS carry_forward_enabled boolean DEFAULT false;
ALTER TABLE public.leave_types ADD COLUMN IF NOT EXISTS carry_forward_max_days integer DEFAULT 0;
ALTER TABLE public.leave_types ADD COLUMN IF NOT EXISTS carry_forward_expiry_months integer DEFAULT 12;
ALTER TABLE public.leave_types ADD COLUMN IF NOT EXISTS is_statutory boolean DEFAULT false;
ALTER TABLE public.leave_types ADD COLUMN IF NOT EXISTS display_order integer DEFAULT 0;
ALTER TABLE public.leave_types ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;

-- 2.2 leave_policies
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

ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS region text;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS employee_category text DEFAULT 'full_time';
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS entitlement_unit text DEFAULT 'working_days';
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS accrual_frequency text DEFAULT 'yearly';
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS accrual_cap numeric;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS probation_period_months integer DEFAULT 0;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS min_service_months integer DEFAULT 0;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS max_consecutive_days integer;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS min_notice_days integer DEFAULT 1;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS carry_forward_enabled boolean DEFAULT false;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS carry_forward_max_days numeric DEFAULT 0;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS carry_forward_expiry_months integer DEFAULT 12;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS expiry_after_months integer;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS requires_medical_certificate boolean DEFAULT false;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS certificate_after_days integer DEFAULT 3;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS paid_percentage numeric DEFAULT 100;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS effective_from date DEFAULT now();
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS effective_to date;
ALTER TABLE public.leave_policies ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;

-- 2.3 employee_leave_balances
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

ALTER TABLE public.employee_leave_balances ADD COLUMN IF NOT EXISTS policy_id uuid;
ALTER TABLE public.employee_leave_balances ADD COLUMN IF NOT EXISTS carried_forward_days numeric DEFAULT 0;
ALTER TABLE public.employee_leave_balances ADD COLUMN IF NOT EXISTS adjusted_days numeric DEFAULT 0;
ALTER TABLE public.employee_leave_balances ADD COLUMN IF NOT EXISTS current_balance numeric DEFAULT 0;
ALTER TABLE public.employee_leave_balances ADD COLUMN IF NOT EXISTS accrual_method text DEFAULT 'yearly_front_load';
ALTER TABLE public.employee_leave_balances ADD COLUMN IF NOT EXISTS accrual_start_date date DEFAULT now();
ALTER TABLE public.employee_leave_balances ADD COLUMN IF NOT EXISTS accrual_end_date date DEFAULT now();
ALTER TABLE public.employee_leave_balances ADD COLUMN IF NOT EXISTS last_accrual_date date;
ALTER TABLE public.employee_leave_balances ADD COLUMN IF NOT EXISTS next_accrual_date date;
ALTER TABLE public.employee_leave_balances ADD COLUMN IF NOT EXISTS expiry_date date;
ALTER TABLE public.employee_leave_balances ADD COLUMN IF NOT EXISTS reset_date date;
ALTER TABLE public.employee_leave_balances ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;
ALTER TABLE public.employee_leave_balances ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;

-- 2.4 leave_requests
CREATE TABLE IF NOT EXISTS public.leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  leave_type_id uuid NOT NULL REFERENCES public.leave_types(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  total_days numeric NOT NULL DEFAULT 0,
  working_days integer,
  calendar_days integer,
  reason text,
  supporting_document_url text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  employee_comment text,
  manager_comment text,
  department text,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  comment text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Backfill missing columns if older leave_requests schema already exists
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS company_id uuid;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS leave_type_id uuid;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS total_days numeric DEFAULT 0;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS working_days integer;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS calendar_days integer;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS supporting_document_url text;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS employee_comment text;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS manager_comment text;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS department text;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS reviewed_by uuid;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS comment text;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS submitted_at timestamptz DEFAULT now();
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS approved_at timestamptz;

-- 2.5 leave_approvals
CREATE TABLE IF NOT EXISTS public.leave_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  leave_request_id uuid NOT NULL REFERENCES public.leave_requests(id) ON DELETE CASCADE,
  approver_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  approver_name text,
  approver_role text NOT NULL DEFAULT 'manager',
  level integer NOT NULL DEFAULT 1,
  approval_level integer,
  action text NOT NULL DEFAULT 'pending' CHECK (action IN ('pending', 'approved', 'rejected', 'skipped')),
  comments text,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.leave_approvals ADD COLUMN IF NOT EXISTS company_id uuid;
ALTER TABLE public.leave_approvals ADD COLUMN IF NOT EXISTS approver_name text;
ALTER TABLE public.leave_approvals ADD COLUMN IF NOT EXISTS approver_role text DEFAULT 'manager';
ALTER TABLE public.leave_approvals ADD COLUMN IF NOT EXISTS approval_level integer;
ALTER TABLE public.leave_approvals ADD COLUMN IF NOT EXISTS comments text;
ALTER TABLE public.leave_approvals ADD COLUMN IF NOT EXISTS approved_at timestamptz;

-- 2.6 public_holidays
CREATE TABLE IF NOT EXISTS public.public_holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  country text NOT NULL,
  region text,
  holiday_name text NOT NULL,
  holiday_date date NOT NULL,
  year integer NOT NULL,
  is_recurring boolean NOT NULL DEFAULT false,
  is_working_day boolean NOT NULL DEFAULT false,
  holiday_type text NOT NULL DEFAULT 'national',
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Backfill/adjust columns if an older public_holidays schema already exists
ALTER TABLE public.public_holidays ADD COLUMN IF NOT EXISTS region text;
ALTER TABLE public.public_holidays ADD COLUMN IF NOT EXISTS holiday_name text;
ALTER TABLE public.public_holidays ADD COLUMN IF NOT EXISTS holiday_date date;
ALTER TABLE public.public_holidays ADD COLUMN IF NOT EXISTS year integer;
ALTER TABLE public.public_holidays ADD COLUMN IF NOT EXISTS is_recurring boolean DEFAULT false;
ALTER TABLE public.public_holidays ADD COLUMN IF NOT EXISTS is_working_day boolean DEFAULT false;
ALTER TABLE public.public_holidays ADD COLUMN IF NOT EXISTS holiday_type text DEFAULT 'national';
ALTER TABLE public.public_holidays ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;
ALTER TABLE public.public_holidays ADD COLUMN IF NOT EXISTS description text;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'public_holidays' AND column_name = 'name') THEN
    UPDATE public.public_holidays
       SET holiday_name = COALESCE(holiday_name, name)
     WHERE holiday_name IS NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'public_holidays' AND column_name = 'date') THEN
    UPDATE public.public_holidays
       SET holiday_date = COALESCE(holiday_date, date)
     WHERE holiday_date IS NULL;
  END IF;
END $$;

-- 2.7 leave_documents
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

ALTER TABLE public.leave_documents ADD COLUMN IF NOT EXISTS company_id uuid;
ALTER TABLE public.leave_documents ADD COLUMN IF NOT EXISTS employee_id uuid;
ALTER TABLE public.leave_documents ADD COLUMN IF NOT EXISTS document_type text DEFAULT 'supporting';
ALTER TABLE public.leave_documents ADD COLUMN IF NOT EXISTS file_size integer;
ALTER TABLE public.leave_documents ADD COLUMN IF NOT EXISTS mime_type text;
ALTER TABLE public.leave_documents ADD COLUMN IF NOT EXISTS is_verified boolean DEFAULT false;
ALTER TABLE public.leave_documents ADD COLUMN IF NOT EXISTS verified_by uuid;
ALTER TABLE public.leave_documents ADD COLUMN IF NOT EXISTS verified_at timestamptz;
ALTER TABLE public.leave_documents ADD COLUMN IF NOT EXISTS notes text;

-- 2.8 leave_settings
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

ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS country text DEFAULT 'Lesotho';
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS timezone text DEFAULT 'Africa/Maseru';
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS weekend_days integer[] DEFAULT '{0,6}';
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS working_days_per_week integer DEFAULT 5;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS leave_year_start_month integer DEFAULT 1;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS leave_year_start_day integer DEFAULT 1;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS probation_period_months integer DEFAULT 3;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS carry_forward_enabled boolean DEFAULT false;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS carry_forward_max_months integer DEFAULT 12;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS auto_approve_threshold_days integer DEFAULT 0;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS require_manager_approval boolean DEFAULT true;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS require_hr_approval boolean DEFAULT false;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS send_email_notifications boolean DEFAULT true;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS email_from_address text;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS email_from_name text;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS allow_employee_cancel boolean DEFAULT true;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS cancel_before_start_days integer DEFAULT 1;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS balance_check_required boolean DEFAULT true;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS negative_balance_allowed boolean DEFAULT false;
ALTER TABLE public.leave_settings ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;

-- 2.9 leave_audit_logs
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

ALTER TABLE public.leave_audit_logs ADD COLUMN IF NOT EXISTS company_id uuid;
ALTER TABLE public.leave_audit_logs ADD COLUMN IF NOT EXISTS leave_request_id uuid;
ALTER TABLE public.leave_audit_logs ADD COLUMN IF NOT EXISTS employee_id uuid;
ALTER TABLE public.leave_audit_logs ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE public.leave_audit_logs ADD COLUMN IF NOT EXISTS old_value jsonb;
ALTER TABLE public.leave_audit_logs ADD COLUMN IF NOT EXISTS new_value jsonb;
ALTER TABLE public.leave_audit_logs ADD COLUMN IF NOT EXISTS comments text;
ALTER TABLE public.leave_audit_logs ADD COLUMN IF NOT EXISTS ip_address text;
ALTER TABLE public.leave_audit_logs ADD COLUMN IF NOT EXISTS user_agent text;

-- ============================================================
-- 3. INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_leave_types_company ON public.leave_types(company_id, status);
CREATE INDEX IF NOT EXISTS idx_leave_policies_company ON public.leave_policies(company_id, leave_type_id, country);
CREATE INDEX IF NOT EXISTS idx_employee_leave_balances_employee ON public.employee_leave_balances(company_id, employee_id, is_active);
CREATE INDEX IF NOT EXISTS idx_leave_requests_employee ON public.leave_requests(employee_id, status, start_date);
CREATE INDEX IF NOT EXISTS idx_leave_requests_dates ON public.leave_requests(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_leave_requests_reviewed_by ON public.leave_requests(reviewed_by);
CREATE INDEX IF NOT EXISTS idx_leave_requests_department ON public.leave_requests(department);

-- leave_approvals may have been created earlier with `level` instead of `approval_level`
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leave_approvals' AND column_name = 'approval_level') THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_leave_approvals_request ON public.leave_approvals(leave_request_id, approval_level)';
  ELSIF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leave_approvals' AND column_name = 'level') THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_leave_approvals_request ON public.leave_approvals(leave_request_id, level)';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_public_holidays_country_date ON public.public_holidays(company_id, country, holiday_date);
CREATE INDEX IF NOT EXISTS idx_leave_documents_request ON public.leave_documents(leave_request_id);
CREATE INDEX IF NOT EXISTS idx_leave_settings_company ON public.leave_settings(company_id);
CREATE INDEX IF NOT EXISTS idx_leave_audit_logs_request ON public.leave_audit_logs(leave_request_id);
CREATE INDEX IF NOT EXISTS idx_leave_audit_logs_employee ON public.leave_audit_logs(company_id, employee_id, created_at);

-- ============================================================
-- 4. TRIGGERS
-- ============================================================

DROP TRIGGER IF EXISTS update_leave_types_updated_at ON public.leave_types;
CREATE TRIGGER update_leave_types_updated_at
  BEFORE UPDATE ON public.leave_types
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_leave_policies_updated_at ON public.leave_policies;
CREATE TRIGGER update_leave_policies_updated_at
  BEFORE UPDATE ON public.leave_policies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_employee_leave_balances_updated_at ON public.employee_leave_balances;
CREATE TRIGGER update_employee_leave_balances_updated_at
  BEFORE UPDATE ON public.employee_leave_balances
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_leave_requests_updated_at ON public.leave_requests;
CREATE TRIGGER update_leave_requests_updated_at
  BEFORE UPDATE ON public.leave_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_leave_approvals_updated_at ON public.leave_approvals;
CREATE TRIGGER update_leave_approvals_updated_at
  BEFORE UPDATE ON public.leave_approvals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_public_holidays_updated_at ON public.public_holidays;
CREATE TRIGGER update_public_holidays_updated_at
  BEFORE UPDATE ON public.public_holidays
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_leave_documents_updated_at ON public.leave_documents;
CREATE TRIGGER update_leave_documents_updated_at
  BEFORE UPDATE ON public.leave_documents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_leave_settings_updated_at ON public.leave_settings;
CREATE TRIGGER update_leave_settings_updated_at
  BEFORE UPDATE ON public.leave_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- 5. ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.leave_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_leave_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_audit_logs ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl text;
  pol text;
BEGIN
  FOR tbl IN VALUES
    ('leave_types'),('leave_policies'),('employee_leave_balances'),
    ('leave_requests'),('leave_approvals'),('public_holidays'),
    ('leave_documents'),('leave_settings'),('leave_audit_logs')
  LOOP
    FOR pol IN VALUES ('read_policy'), ('write_policy')
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol, tbl);
    END LOOP;
  END LOOP;
END $$;

-- leave_types
CREATE POLICY read_policy ON public.leave_types
  FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id());

CREATE POLICY write_policy ON public.leave_types
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

-- leave_policies
CREATE POLICY read_policy ON public.leave_policies
  FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id());

CREATE POLICY write_policy ON public.leave_policies
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

-- employee_leave_balances
CREATE POLICY read_policy ON public.employee_leave_balances
  FOR SELECT TO authenticated USING (
    public.is_global_owner()
    OR company_id = public.get_current_company_id()
    OR employee_id IN (
      SELECT id FROM public.employees WHERE user_id = auth.uid()
    )
  );

CREATE POLICY write_policy ON public.employee_leave_balances
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

-- leave_requests
CREATE POLICY read_policy ON public.leave_requests
  FOR SELECT TO authenticated USING (
    public.is_global_owner()
    OR company_id = public.get_current_company_id()
    OR employee_id IN (
      SELECT id FROM public.employees WHERE user_id = auth.uid()
    )
  );

CREATE POLICY write_policy ON public.leave_requests
  FOR ALL TO authenticated USING (
    public.is_global_owner()
    OR public.can_write_company(company_id)
    OR employee_id IN (
      SELECT id FROM public.employees WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_global_owner()
    OR public.can_write_company(company_id)
    OR employee_id IN (
      SELECT id FROM public.employees WHERE user_id = auth.uid()
    )
  );

-- leave_approvals
CREATE POLICY read_policy ON public.leave_approvals
  FOR SELECT TO authenticated USING (
    public.is_global_owner()
    OR company_id = public.get_current_company_id()
  );

CREATE POLICY write_policy ON public.leave_approvals
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

-- public_holidays
CREATE POLICY read_policy ON public.public_holidays
  FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id());

CREATE POLICY write_policy ON public.public_holidays
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

-- leave_documents
CREATE POLICY read_policy ON public.leave_documents
  FOR SELECT TO authenticated USING (
    public.is_global_owner()
    OR company_id = public.get_current_company_id()
  );

CREATE POLICY write_policy ON public.leave_documents
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

-- leave_settings
CREATE POLICY read_policy ON public.leave_settings
  FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id());

CREATE POLICY write_policy ON public.leave_settings
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

-- leave_audit_logs
CREATE POLICY read_policy ON public.leave_audit_logs
  FOR SELECT TO authenticated USING (
    public.is_global_owner()
    OR company_id = public.get_current_company_id()
  );

CREATE POLICY write_policy ON public.leave_audit_logs
  FOR ALL TO authenticated USING (public.is_global_owner() OR public.can_write_company(company_id))
  WITH CHECK (public.is_global_owner() OR public.can_write_company(company_id));

-- ============================================================
-- 6. AUTOMATIC FUNCTIONS
-- ============================================================

CREATE OR REPLACE FUNCTION public.recalculate_balance(p_balance_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.employee_leave_balances
  SET
    current_balance = GREATEST(0, entitlement_days + carried_forward_days + COALESCE(adjusted_days, 0) - used_days - pending_days),
    updated_at = now()
  WHERE id = p_balance_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.recalculate_employee_balances(p_employee_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.employee_leave_balances
  SET
    current_balance = GREATEST(0, entitlement_days + carried_forward_days + COALESCE(adjusted_days, 0) - used_days - pending_days),
    updated_at = now()
  WHERE employee_id = p_employee_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_leave_balance(
  p_employee_id uuid,
  p_leave_type_id uuid,
  p_year integer DEFAULT EXTRACT(YEAR FROM now())::integer
)
RETURNS TABLE (
  leave_type_id uuid,
  entitlement_days numeric,
  used_days numeric,
  pending_days numeric,
  carried_forward_days numeric,
  adjusted_days numeric,
  current_balance numeric
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    elb.leave_type_id,
    elb.entitlement_days,
    elb.used_days,
    elb.pending_days,
    elb.carried_forward_days,
    elb.adjusted_days,
    elb.current_balance
  FROM public.employee_leave_balances elb
  WHERE elb.employee_id = p_employee_id
    AND elb.leave_type_id = p_leave_type_id
    AND elb.accrual_start_date IS NOT NULL
    AND (
      EXTRACT(YEAR FROM elb.accrual_start_date) = p_year
      OR EXTRACT(YEAR FROM COALESCE(elb.accrual_end_date, elb.accrual_start_date)) = p_year
    )
  LIMIT 1;
$$;

-- ============================================================
-- 7. SAMPLE DATA
-- ============================================================

-- Ensure a default company exists for sample data
DO $$
DECLARE
  default_company_id uuid;
BEGIN
  SELECT id INTO default_company_id FROM public.companies LIMIT 1;
  IF default_company_id IS NULL THEN
    INSERT INTO public.companies (company_name, registration_number, country, city, currency, currency_symbol, timezone, subscription_plan, subscription_status, license_status, status)
    VALUES ('Default Company', 'DEFAULT-001', 'Lesotho', 'Maseru', 'LSL', 'M', 'Africa/Maseru', 'trial', 'active', 'active', 'active')
    ON CONFLICT (registration_number) DO UPDATE SET updated_at = now()
    RETURNING id INTO default_company_id;
  END IF;

  INSERT INTO public.leave_types (
    company_id,
    name,
    code,
    description,
    color,
    icon,
    paid_leave,
    requires_document,
    default_days_allowed,
    status,
    requires_approval,
    min_notice_days,
    approval_levels,
    carry_forward_enabled,
    carry_forward_max_days,
    carry_forward_expiry_months,
    is_statutory,
    display_order
  )
  VALUES
    (default_company_id, 'Annual Leave', 'annual', 'Yearly vacation leave', '#3b82f6', 'CalendarDays', true, false, 21, 'active', true, 1, 1, true, 5, 12, true, 1),
    (default_company_id, 'Sick Leave', 'sick', 'Medical leave for illness', '#f97316', 'HeartPulse', true, true, 10, 'active', true, 0, 1, false, 0, 12, true, 2),
    (default_company_id, 'Maternity Leave', 'maternity', 'Leave for childbirth', '#ec4899', 'Baby', true, true, 90, 'active', true, 30, 2, false, 0, 12, true, 3),
    (default_company_id, 'Paternity Leave', 'paternity', 'Leave for new fathers', '#3b82f6', 'Baby', true, true, 14, 'active', true, 30, 1, false, 0, 12, true, 4),
    (default_company_id, 'Parental Leave', 'parental', 'Bonding leave for parents', '#8b5cf6', 'Users', true, true, 30, 'active', true, 30, 1, false, 0, 12, true, 5),
    (default_company_id, 'Emergency Leave', 'emergency', 'Urgent personal matters', '#ef4444', 'AlertTriangle', true, false, 5, 'active', true, 1, 1, false, 0, 12, false, 6),
    (default_company_id, 'Bereavement Leave', 'bereavement', 'Leave due to family death', '#64748b', 'Flower2', true, false, 5, 'active', false, 0, 1, false, 0, 12, false, 7),
    (default_company_id, 'Study Leave', 'study', 'Educational purposes', '#10b981', 'GraduationCap', true, true, 10, 'active', true, 14, 2, false, 0, 12, false, 8),
    (default_company_id, 'Unpaid Leave', 'unpaid', 'Leave without pay', '#64748b', 'Clock', false, false, 0, 'active', true, 7, 1, false, 0, 12, false, 9),
    (default_company_id, 'Compassionate Leave', 'compassionate', 'Family emergency leave', '#f59e0b', 'Heart', true, false, 5, 'active', false, 0, 1, false, 0, 12, false, 10)
  ON CONFLICT (company_id, code) DO NOTHING;
END $$;

-- ============================================================
-- 8. GRANTS
-- ============================================================

GRANT ALL ON public.leave_types TO service_role;
GRANT ALL ON public.leave_policies TO service_role;
GRANT ALL ON public.employee_leave_balances TO service_role;
GRANT ALL ON public.leave_requests TO service_role;
GRANT ALL ON public.leave_approvals TO service_role;
GRANT ALL ON public.public_holidays TO service_role;
GRANT ALL ON public.leave_documents TO service_role;
GRANT ALL ON public.leave_settings TO service_role;
GRANT ALL ON public.leave_audit_logs TO service_role;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
