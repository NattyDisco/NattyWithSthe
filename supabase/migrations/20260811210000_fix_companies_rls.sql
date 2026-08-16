-- Fix RLS policies for companies and user_roles tables
-- This resolves the 403 error blocking CompanyContext and LeaveSettings

-- ============================================================
-- 1. FIX GLOBAL OWNER FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION public.is_global_owner()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = auth.uid()
      AND lower(email) = 'ndabanattyhlojeng@gmail.com'
  );
$$;

-- ============================================================
-- 2. FIX get_current_company_id
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_current_company_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT company_id FROM public.user_roles
  WHERE user_id = auth.uid()
    AND role IN ('super_admin', 'admin', 'manager', 'employee')
    AND company_id IS NOT NULL
  LIMIT 1;
$$;

-- ============================================================
-- 3. FIX can_write_company
-- ============================================================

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

-- ============================================================
-- 4. DROP ALL EXISTING POLICIES ON companies
-- ============================================================

DO $$
DECLARE
  pol text;
BEGIN
  FOR pol IN (
    SELECT policyname FROM pg_policies WHERE tablename = 'companies' AND schemaname = 'public'
  ) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.companies', pol);
  END LOOP;
END $$;

-- ============================================================
-- 5. DROP ALL EXISTING POLICIES ON user_roles
-- ============================================================

DO $$
DECLARE
  pol text;
BEGIN
  FOR pol IN (
    SELECT policyname FROM pg_policies WHERE tablename = 'user_roles' AND schemaname = 'public'
  ) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.user_roles', pol);
  END LOOP;
END $$;

-- ============================================================
-- 6. CREATE SIMPLE, WORKING POLICIES ON companies
-- ============================================================

-- Global owner can read all companies
CREATE POLICY "Global owner reads all companies" ON public.companies
  FOR SELECT TO authenticated
  USING (public.is_global_owner());

-- Users can read their own company
CREATE POLICY "Users read own company" ON public.companies
  FOR SELECT TO authenticated
  USING (
    id IN (
      SELECT company_id FROM public.user_roles
      WHERE user_id = auth.uid() AND company_id IS NOT NULL
    )
  );

-- Global owner can write companies
CREATE POLICY "Global owner writes companies" ON public.companies
  FOR ALL TO authenticated
  USING (public.is_global_owner())
  WITH CHECK (public.is_global_owner());

-- ============================================================
-- 7. CREATE SIMPLE, WORKING POLICIES ON user_roles
-- ============================================================

-- Users can read their own roles
CREATE POLICY "Users read own roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Global owner can read all roles
CREATE POLICY "Global owner reads all roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (public.is_global_owner());

-- Admins can manage roles
CREATE POLICY "Admins manage roles" ON public.user_roles
  FOR ALL TO authenticated
  USING (
    public.is_global_owner()
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role IN ('super_admin', 'admin', 'manager')
        AND ur.company_id IS NOT NULL
    )
  )
  WITH CHECK (
    public.is_global_owner()
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role IN ('super_admin', 'admin', 'manager')
        AND ur.company_id IS NOT NULL
    )
  );

-- ============================================================
-- 8. GRANT PERMISSIONS
-- ============================================================

GRANT SELECT ON public.companies TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
