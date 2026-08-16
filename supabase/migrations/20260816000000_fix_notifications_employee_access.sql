-- Fix notifications so employees (who do not have Supabase Auth accounts)
-- can receive and read notifications created by admins/super admins.
--
-- Changes:
-- 1. Add employee_id column to notifications for employee-targeted notifications
-- 2. Allow anon + authenticated access with RLS
-- 3. Update indexes

-- ============================================================
-- 1. ADD employee_id COLUMN
-- ============================================================
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_notifications_employee ON public.notifications(employee_id, company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread_employee ON public.notifications(employee_id, is_read) WHERE is_read = false AND employee_id IS NOT NULL;

-- ============================================================
-- 2. UPDATE RLS POLICIES
-- ============================================================
DROP POLICY IF EXISTS read_policy ON public.notifications;
DROP POLICY IF EXISTS write_policy ON public.notifications;

-- Allow anon (employee) and authenticated (admin) reads.
-- For anon users, get_current_company_id() returns NULL, so we allow
-- company-scoped reads and rely on the app query to filter by employee_id/user_id.
CREATE POLICY read_policy ON public.notifications
  FOR SELECT TO anon, authenticated
  USING (
    public.is_global_owner()
    OR company_id = public.get_current_company_id()
  );

-- Allow anon + authenticated writes for admins/global owner.
CREATE POLICY write_policy ON public.notifications
  FOR ALL TO anon, authenticated
  USING (
    public.is_global_owner()
    OR public.can_write_company(company_id)
  )
  WITH CHECK (
    public.is_global_owner()
    OR public.can_write_company(company_id)
  );

-- ============================================================
-- 3. GRANTS
-- ============================================================
GRANT ALL ON public.notifications TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
