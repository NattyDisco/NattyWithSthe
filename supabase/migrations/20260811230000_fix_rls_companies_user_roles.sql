-- ============================================================
-- FIX RLS: companies + user_roles + helper functions
-- Safe to run multiple times. Replace existing objects.
-- ============================================================

-- 1. Fix helper functions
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

-- 2. Replace policies on companies
DROP POLICY IF EXISTS "Admins see all companies" ON public.companies;
DROP POLICY IF EXISTS "Admins write companies" ON public.companies;
DROP POLICY IF EXISTS "Users read own company" ON public.companies;

CREATE POLICY "Admins see all companies" ON public.companies
  FOR SELECT TO authenticated
  USING (public.is_global_owner() OR id = public.get_current_company_id());

CREATE POLICY "Admins write companies" ON public.companies
  FOR ALL TO authenticated
  USING (public.is_global_owner())
  WITH CHECK (public.is_global_owner());

-- 3. Replace policies on user_roles
DROP POLICY IF EXISTS "Users view own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Global owner reads all roles" ON public.user_roles;

CREATE POLICY "Users view own roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Admins manage roles" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 4. Ensure permissions
GRANT SELECT ON public.companies TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
