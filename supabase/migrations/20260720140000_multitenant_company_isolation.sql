-- ============================================================
-- MULTI-TENANT (MULTI-COMPANY) HR & ATTENDANCE PLATFORM
-- Project: xlxwgtkslqusazhpzlqq
--
-- This migration converts the single-company schema into a
-- true multi-tenant SaaS platform where:
--   - Every business table belongs to exactly ONE company
--   - Row Level Security enforces company isolation
--   - A Global System Owner can view/manage all companies
--   - Company Super Admins can only access their own company
--
-- Existing data is migrated into a default company so nothing
-- is lost.
-- ============================================================

-- ============================================================
-- 1. COMPANIES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL,
  trading_name text,
  registration_number text UNIQUE,
  tax_number text,
  business_type text,
  industry text,
  country text NOT NULL DEFAULT 'Lesotho',
  city text NOT NULL DEFAULT 'Maseru',
  physical_address text,
  postal_address text,
  phone text,
  email text,
  website text,
  logo_url text,
  currency text NOT NULL DEFAULT 'LSL',
  currency_symbol text NOT NULL DEFAULT 'M',
  timezone text NOT NULL DEFAULT 'Africa/Maseru',
  employee_count integer DEFAULT 0,
  subscription_plan text NOT NULL DEFAULT 'trial',
  subscription_status text NOT NULL DEFAULT 'active',
  subscription_start_date date DEFAULT now(),
  subscription_expiry_date date,
  license_status text NOT NULL DEFAULT 'active',
  max_employees integer DEFAULT 50,
  storage_limit_mb integer DEFAULT 500,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for company lookups
CREATE INDEX IF NOT EXISTS idx_companies_registration ON public.companies(registration_number);
CREATE INDEX IF NOT EXISTS idx_companies_status ON public.companies(status);
CREATE INDEX IF NOT EXISTS idx_companies_subscription ON public.companies(subscription_plan, subscription_status);

-- ============================================================
-- 2. ADD company_id TO ALL BUSINESS TABLES
-- ============================================================

-- Helper: add company_id column + index if missing
DO $$
DECLARE
  tbl text;
  col_exists boolean;
BEGIN
  FOR tbl IN VALUES
    ('profiles'),
    ('user_roles'),
    ('employees'),
    ('attendance'),
    ('leave_requests'),
    ('documents'),
    ('branches'),
    ('announcements'),
    ('products'),
    ('sales'),
    ('sale_items'),
    ('tasks'),
    ('vip_customers'),
    ('vip_transactions'),
    ('audit_logs')
  LOOP
    -- Add column if missing
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS company_id uuid', tbl);
    -- Add index if missing
    EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_company_id ON public.%I(company_id)', tbl, tbl);
  END LOOP;
END $$;

-- ============================================================
-- 3. CREATE DEFAULT COMPANY AND MIGRATE EXISTING DATA
-- ============================================================
DO $$
DECLARE
  default_company_id uuid;
BEGIN
  -- Insert or get default company
  INSERT INTO public.companies (
    company_name, registration_number, country, city,
    currency, currency_symbol, timezone,
    subscription_plan, subscription_status, license_status, status
  ) VALUES (
    'Default Company', 'DEFAULT-001', 'Lesotho', 'Maseru',
    'LSL', 'M', 'Africa/Maseru',
    'trial', 'active', 'active', 'active'
  )
  ON CONFLICT (registration_number) DO UPDATE SET updated_at = now()
  RETURNING id INTO default_company_id;

  IF default_company_id IS NULL THEN
    SELECT id INTO default_company_id FROM public.companies WHERE registration_number = 'DEFAULT-001';
  END IF;

  IF default_company_id IS NULL THEN
    SELECT id INTO default_company_id FROM public.companies WHERE registration_number = 'DEFAULT-001';
  END IF;

  -- Migrate all existing data to default company
  UPDATE public.employees SET company_id = default_company_id WHERE company_id IS NULL;
  UPDATE public.attendance SET company_id = default_company_id WHERE company_id IS NULL;
  UPDATE public.leave_requests SET company_id = default_company_id WHERE company_id IS NULL;
  UPDATE public.documents SET company_id = default_company_id WHERE company_id IS NULL;
  UPDATE public.branches SET company_id = default_company_id WHERE company_id IS NULL;
  UPDATE public.announcements SET company_id = default_company_id WHERE company_id IS NULL;
  UPDATE public.products SET company_id = default_company_id WHERE company_id IS NULL;
  UPDATE public.sales SET company_id = default_company_id WHERE company_id IS NULL;
  UPDATE public.sale_items SET company_id = default_company_id WHERE company_id IS NULL;
  UPDATE public.tasks SET company_id = default_company_id WHERE company_id IS NULL;
  UPDATE public.vip_customers SET company_id = default_company_id WHERE company_id IS NULL;
  UPDATE public.vip_transactions SET company_id = default_company_id WHERE company_id IS NULL;
  UPDATE public.audit_logs SET company_id = default_company_id WHERE company_id IS NULL;
  UPDATE public.profiles SET company_id = default_company_id WHERE company_id IS NULL;
  UPDATE public.user_roles SET company_id = default_company_id WHERE company_id IS NULL;

  -- Make company_id NOT NULL after migration
  ALTER TABLE public.employees ALTER COLUMN company_id SET NOT NULL;
  ALTER TABLE public.attendance ALTER COLUMN company_id SET NOT NULL;
  ALTER TABLE public.leave_requests ALTER COLUMN company_id SET NOT NULL;
  ALTER TABLE public.documents ALTER COLUMN company_id SET NOT NULL;
  ALTER TABLE public.branches ALTER COLUMN company_id SET NOT NULL;
  ALTER TABLE public.announcements ALTER COLUMN company_id SET NOT NULL;
  ALTER TABLE public.products ALTER COLUMN company_id SET NOT NULL;
  ALTER TABLE public.sales ALTER COLUMN company_id SET NOT NULL;
  ALTER TABLE public.sale_items ALTER COLUMN company_id SET NOT NULL;
  ALTER TABLE public.tasks ALTER COLUMN company_id SET NOT NULL;
  ALTER TABLE public.vip_customers ALTER COLUMN company_id SET NOT NULL;
  ALTER TABLE public.vip_transactions ALTER COLUMN company_id SET NOT NULL;
  ALTER TABLE public.audit_logs ALTER COLUMN company_id SET NOT NULL;
  ALTER TABLE public.profiles ALTER COLUMN company_id SET NOT NULL;
  ALTER TABLE public.user_roles ALTER COLUMN company_id SET NOT NULL;

  -- Add foreign key constraints
  ALTER TABLE public.employees ADD CONSTRAINT fk_employees_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
  ALTER TABLE public.attendance ADD CONSTRAINT fk_attendance_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
  ALTER TABLE public.leave_requests ADD CONSTRAINT fk_leave_requests_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
  ALTER TABLE public.documents ADD CONSTRAINT fk_documents_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
  ALTER TABLE public.branches ADD CONSTRAINT fk_branches_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
  ALTER TABLE public.announcements ADD CONSTRAINT fk_announcements_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
  ALTER TABLE public.products ADD CONSTRAINT fk_products_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
  ALTER TABLE public.sales ADD CONSTRAINT fk_sales_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
  ALTER TABLE public.sale_items ADD CONSTRAINT fk_sale_items_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
  ALTER TABLE public.tasks ADD CONSTRAINT fk_tasks_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
  ALTER TABLE public.vip_customers ADD CONSTRAINT fk_vip_customers_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
  ALTER TABLE public.vip_transactions ADD CONSTRAINT fk_vip_transactions_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
  ALTER TABLE public.audit_logs ADD CONSTRAINT fk_audit_logs_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
  ALTER TABLE public.profiles ADD CONSTRAINT fk_profiles_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
  ALTER TABLE public.user_roles ADD CONSTRAINT fk_user_roles_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
END $$;

-- ============================================================
-- 4. ROW LEVEL SECURITY POLICIES
-- ============================================================

-- Enable RLS on all tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN VALUES
    ('companies'),
    ('profiles'),
    ('user_roles'),
    ('employees'),
    ('attendance'),
    ('leave_requests'),
    ('documents'),
    ('branches'),
    ('announcements'),
    ('products'),
    ('sales'),
    ('sale_items'),
    ('tasks'),
    ('vip_customers'),
    ('vip_transactions'),
    ('audit_logs')
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
  END LOOP;
END $$;

-- Global System Owner check
CREATE OR REPLACE FUNCTION public.is_global_owner()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = auth.uid() AND lower(email) = 'ndabanattyhlojeng@gmail.com'
  );
$$;

-- Get current user's company_id
CREATE OR REPLACE FUNCTION public.get_current_company_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT company_id FROM public.user_roles
  WHERE user_id = auth.uid() AND role IN ('super_admin', 'admin', 'manager')
  LIMIT 1;
$$;

-- Drop existing policies if they exist
DO $$
DECLARE
  tbl text;
  pol text;
BEGIN
  FOR tbl IN VALUES
    ('companies'),('profiles'),('user_roles'),('employees'),
    ('attendance'),('leave_requests'),('documents'),('branches'),
    ('announcements'),('products'),('sales'),('sale_items'),
    ('tasks'),('vip_customers'),('vip_transactions'),('audit_logs')
  LOOP
    FOR pol IN VALUES
      ('read_policy'), ('write_policy')
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol, tbl);
    END LOOP;
  END LOOP;
END $$;

-- Apply policies to all tables: members can read their company, admins can write
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN VALUES
    ('profiles'),('user_roles'),('employees'),
    ('attendance'),('leave_requests'),('documents'),('branches'),
    ('announcements'),('products'),('sales'),('sale_items'),
    ('tasks'),('vip_customers'),('vip_transactions'),('audit_logs')
  LOOP
    -- SELECT: global owner OR same company
    EXECUTE format('CREATE POLICY read_policy ON public.%I FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id())', tbl);
    -- INSERT/UPDATE/DELETE: global owner OR company admin
    EXECUTE format('CREATE POLICY write_policy ON public.%I FOR ALL TO authenticated USING (public.is_global_owner() OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND company_id = public.get_current_company_id() AND role IN (''super_admin'',''admin'',''manager''))) WITH CHECK (public.is_global_owner() OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND company_id = public.get_current_company_id() AND role IN (''super_admin'',''admin'',''manager'')))', tbl);
  END LOOP;
END $$;

-- Companies table: global owner can do everything, others can read their own
CREATE POLICY read_policy ON public.companies FOR SELECT TO authenticated USING (public.is_global_owner() OR id = public.get_current_company_id());
CREATE POLICY write_policy ON public.companies FOR ALL TO authenticated USING (public.is_global_owner()) WITH CHECK (public.is_global_owner());

-- ============================================================
-- 5. COMPANY REGISTRATION FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION public.register_company(
  p_company_name text,
  p_registration_number text,
  p_admin_email text,
  p_admin_name text,
  p_admin_password text,
  p_admin_phone text,
  p_admin_job_title text DEFAULT 'Super Administrator',
  p_country text DEFAULT 'Lesotho',
  p_city text DEFAULT 'Maseru',
  p_currency text DEFAULT 'LSL',
  p_timezone text DEFAULT 'Africa/Maseru',
  p_subscription_plan text DEFAULT 'trial',
  p_max_employees integer DEFAULT 50
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  new_company_id uuid;
  new_user_id uuid;
BEGIN
  -- Create the company
  INSERT INTO public.companies (
    company_name, registration_number, country, city,
    currency, timezone, subscription_plan, max_employees
  ) VALUES (
    p_company_name, p_registration_number, p_country, p_city,
    p_currency, p_timezone, p_subscription_plan, p_max_employees
  )
  RETURNING id INTO new_company_id;

  -- Create the admin user in auth.users
  -- Note: This is called from the app via Supabase Auth signup, so the user already exists
  -- We just need to create their profile and role

  -- Get the user_id from the email
  SELECT id INTO new_user_id FROM auth.users WHERE lower(email) = lower(p_admin_email);

  IF new_user_id IS NULL THEN
    RAISE EXCEPTION 'User not found. Please sign up first.';
  END IF;

  -- Create profile
  INSERT INTO public.profiles (user_id, company_id, email, display_name, phone, job_title)
  VALUES (new_user_id, new_company_id, p_admin_email, p_admin_name, p_admin_phone, p_admin_job_title)
  ON CONFLICT (user_id) DO UPDATE SET
    company_id = new_company_id,
    display_name = EXCLUDED.display_name,
    phone = EXCLUDED.phone,
    job_title = EXCLUDED.job_title;

  -- Assign super_admin role for this company
  INSERT INTO public.user_roles (user_id, company_id, role)
  VALUES (new_user_id, new_company_id, 'super_admin')
  ON CONFLICT (user_id, company_id) DO UPDATE SET role = 'super_admin';

  RETURN new_company_id;
END;
$$;

-- ============================================================
-- 6. UPDATE SIGNUP TRIGGER FOR MULTI-TENANCY
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  default_company_id uuid;
BEGIN
  -- Get or create default company for legacy signups
  SELECT id INTO default_company_id FROM public.companies WHERE registration_number = 'DEFAULT-001';

  IF default_company_id IS NULL THEN
    INSERT INTO public.companies (company_name, registration_number, country, city, currency, timezone, subscription_plan)
    VALUES ('Default Company', 'DEFAULT-001', 'Lesotho', 'Maseru', 'LSL', 'Africa/Maseru', 'trial')
    RETURNING id INTO default_company_id;
  END IF;

  -- Create profile with company_id
  INSERT INTO public.profiles (user_id, company_id, email, display_name)
  VALUES (NEW.id, default_company_id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)))
  ON CONFLICT (user_id) DO NOTHING;

  -- Assign role based on email
  IF lower(NEW.email) = 'ndabanattyhlojeng@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, company_id, role)
    VALUES (NEW.id, null, 'super_admin')
    ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.user_roles (user_id, company_id, role)
    VALUES (NEW.id, default_company_id, 'employee')
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- 7. GRANT PERMISSIONS
-- ============================================================

-- Grant necessary permissions to authenticated and anon roles
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON public.companies TO service_role;
GRANT ALL ON public.profiles TO service_role;
GRANT ALL ON public.user_roles TO service_role;
GRANT ALL ON public.employees TO service_role;
GRANT ALL ON public.attendance TO service_role;
GRANT ALL ON public.leave_requests TO service_role;
GRANT ALL ON public.documents TO service_role;
GRANT ALL ON public.branches TO service_role;
GRANT ALL ON public.announcements TO service_role;
GRANT ALL ON public.products TO service_role;
GRANT ALL ON public.sales TO service_role;
GRANT ALL ON public.sale_items TO service_role;
GRANT ALL ON public.tasks TO service_role;
GRANT ALL ON public.vip_customers TO service_role;
GRANT ALL ON public.vip_transactions TO service_role;
GRANT ALL ON public.audit_logs TO service_role;

-- ============================================================
-- 8. VERIFICATION
-- ============================================================

-- Verify companies table
SELECT 'companies' as table_name, count(*) as count FROM public.companies;

-- Verify company_id in employees
SELECT 'employees with company_id' as check_name, count(*) as count FROM public.employees WHERE company_id IS NOT NULL;

-- Verify company_id in attendance
SELECT 'attendance with company_id' as check_name, count(*) as count FROM public.attendance WHERE company_id IS NOT NULL;
