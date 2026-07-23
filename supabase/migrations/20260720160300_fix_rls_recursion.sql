-- Fix RLS recursion issue by using a single helper function
-- The previous policies called get_current_company_id() which queried user_roles,
-- causing infinite recursion when RLS policies on user_roles also called get_current_company_id()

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

-- Create a single helper function that checks if user can access a company's data
CREATE OR REPLACE FUNCTION public.can_access_company(p_company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    -- Global owner can access everything
    SELECT 1 FROM auth.users
    WHERE id = auth.uid() AND lower(email) = 'ndabanattyhlojeng@gmail.com'
  )
  OR EXISTS (
    -- Company members can access their company's data
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND company_id = p_company_id
      AND role IN ('super_admin', 'admin', 'manager', 'employee')
  );
$$;

-- Create a single helper function that checks if user can write to a company's data
CREATE OR REPLACE FUNCTION public.can_write_company(p_company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    -- Global owner can write everything
    SELECT 1 FROM auth.users
    WHERE id = auth.uid() AND lower(email) = 'ndabanattyhlojeng@gmail.com'
  )
  OR EXISTS (
    -- Company admins can write to their company's data
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND company_id = p_company_id
      AND role IN ('super_admin', 'admin', 'manager')
  );
$$;

-- Apply policies to all tables using the helper functions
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
    -- SELECT policy
    EXECUTE format('CREATE POLICY read_policy ON public.%I FOR SELECT TO authenticated USING (public.can_access_company(company_id))', tbl);
    -- ALL policy
    EXECUTE format('CREATE POLICY write_policy ON public.%I FOR ALL TO authenticated USING (public.can_write_company(company_id)) WITH CHECK (public.can_write_company(company_id))', tbl);
  END LOOP;
END $$;

-- Companies table: global owner can do everything, others can read their own
CREATE POLICY read_policy ON public.companies FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid() AND lower(email) = 'ndabanattyhlojeng@gmail.com')
  OR id IN (SELECT company_id FROM public.user_roles WHERE user_id = auth.uid() AND company_id IS NOT NULL)
);
CREATE POLICY write_policy ON public.companies FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid() AND lower(email) = 'ndabanattyhlojeng@gmail.com')
) WITH CHECK (
  EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid() AND lower(email) = 'ndabanattyhlojeng@gmail.com')
);
