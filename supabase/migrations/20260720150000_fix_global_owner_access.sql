-- Fix global owner access and make company_id nullable where needed
-- Run this AFTER 20260720140000_multitenant_company_isolation.sql

-- Make company_id nullable on tables that need it
ALTER TABLE public.user_roles ALTER COLUMN company_id DROP NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN company_id DROP NOT NULL;
ALTER TABLE public.audit_logs ALTER COLUMN company_id DROP NOT NULL;

-- Drop existing policies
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
    FOR pol IN VALUES ('read_policy'), ('write_policy')
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol, tbl);
    END LOOP;
  END LOOP;
END $$;

-- Recreate policies
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN VALUES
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
    ('audit_logs'),
    ('profiles'),
    ('user_roles')
  LOOP
    EXECUTE format('CREATE POLICY read_policy ON public.%I FOR SELECT TO authenticated USING (public.is_global_owner() OR company_id = public.get_current_company_id())', tbl);
    EXECUTE format('CREATE POLICY write_policy ON public.%I FOR ALL TO authenticated USING (public.is_global_owner() OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND company_id = public.get_current_company_id() AND role IN (''super_admin'',''admin'',''manager''))) WITH CHECK (public.is_global_owner() OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND company_id = public.get_current_company_id() AND role IN (''super_admin'',''admin'',''manager'')))', tbl);
  END LOOP;
END $$;

-- Companies table
CREATE POLICY read_policy ON public.companies FOR SELECT TO authenticated USING (public.is_global_owner() OR id = public.get_current_company_id());
CREATE POLICY write_policy ON public.companies FOR ALL TO authenticated USING (public.is_global_owner()) WITH CHECK (public.is_global_owner());

-- Function to bootstrap global owner profile and role
CREATE OR REPLACE FUNCTION public.bootstrap_global_owner(p_user_id uuid, p_email text, p_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, company_id, email, display_name)
  VALUES (p_user_id, NULL, p_email, p_name)
  ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    display_name = EXCLUDED.display_name;

  INSERT INTO public.user_roles (user_id, company_id, role)
  VALUES (p_user_id, NULL, 'super_admin')
  ON CONFLICT (user_id, company_id) DO UPDATE SET role = 'super_admin';
END;
$$;

-- Create default company if not exists
DO $$
DECLARE
  default_company_id uuid;
BEGIN
  SELECT id INTO default_company_id FROM public.companies WHERE registration_number = 'DEFAULT-001';
  
  IF default_company_id IS NULL THEN
    INSERT INTO public.companies (
      company_name, registration_number, country, city,
      currency, currency_symbol, timezone,
      subscription_plan, subscription_status, license_status, status
    ) VALUES (
      'Default Company', 'DEFAULT-001', 'Lesotho', 'Maseru',
      'LSL', 'M', 'Africa/Maseru',
      'trial', 'active', 'active', 'active'
    )
    RETURNING id INTO default_company_id;
    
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
  END IF;
END $$;
