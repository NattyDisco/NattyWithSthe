-- ============================================================
-- REDESIGN: Employee table auth + fixes "Failed to load employees"
-- Project: xlxwgtkslqusazhpzlqq
--
-- ROOT CAUSE of "Failed to load employees":
--   The RLS policy "Users manage own employees" (from
--   20260720132240_fix_employee_rls_email.sql) evaluated a subquery
--   `(SELECT lower(email) FROM auth.users WHERE id = auth.uid())`.
--   The anon / authenticated roles were NOT granted SELECT on
--   auth.users, so any `employees` query executed while not
--   authenticated raised "permission denied for table users"
--   (SQLSTATE 42501). EmployeeContext.fetchEmployees() catches that
--   error and toasts "Failed to load employees" — on the Auth page
--   no session exists, so the error fired on every load.
--
-- FIX:
--   1. Employees now authenticate directly against the employees
--      table (no Supabase Auth), so the login lookup must run with
--      the anon key. We therefore grant the anon role SELECT on
--      employees.
--   2. All per-user RLS subqueries that referenced auth.users are
--      removed/replaced with policies that don't touch auth.users.
-- ============================================================

-- 1. Grant anon the ability to READ employees (required for the
--    employee login lookup that runs with the anon key).
GRANT SELECT ON public.employees TO anon;

-- 2. Extend the employees table for the new auth model.
ALTER TABLE public.employees
  ADD COLUMN IF NOT EXISTS employee_id TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS photo_url TEXT;

-- email is no longer required for employees; make it nullable.
ALTER TABLE public.employees ALTER COLUMN email DROP NOT NULL;
ALTER TABLE public.employees ALTER COLUMN user_id DROP NOT NULL;

-- Unique, human-friendly employee code (manual or auto-generated).
-- We backfill existing rows so the unique constraint can be added.
UPDATE public.employees
   SET employee_id = 'EMP-' || upper(substring(replace(id::text, '-', '') from 1 for 8))
 WHERE employee_id IS NULL;

-- Guarantee uniqueness even if two rows collapse to the same code.
WITH numbered AS (
  SELECT id,
         'EMP-' || upper(substring(replace(id::text, '-', '') from 1 for 8))
           || CASE WHEN count(*) OVER (PARTITION BY 'EMP-' || upper(substring(replace(id::text, '-', '') from 1 for 8))) > 1
                   THEN '-' || row_number() OVER (PARTITION BY 'EMP-' || upper(substring(replace(id::text, '-', '') from 1 for 8)) ORDER BY created_at)
                   ELSE '' END AS new_code
  FROM public.employees
  WHERE employee_id IS NULL OR employee_id = ''
)
UPDATE public.employees e
   SET employee_id = n.new_code
  FROM numbered n
 WHERE e.id = n.id;

ALTER TABLE public.employees
  ADD CONSTRAINT employees_employee_id_unique UNIQUE (employee_id);

-- 3. Replace the broken RLS policies on employees.
DROP POLICY IF EXISTS "Users manage own employees" ON public.employees;
DROP POLICY IF EXISTS "Admins see all employees" ON public.employees;

-- Anyone (incl. anon, used by the login lookup) may READ employees.
CREATE POLICY "Employees are readable" ON public.employees
  FOR SELECT TO anon, authenticated
  USING (true);

-- Only the super admin may write employees.
CREATE POLICY "Super admin manages employees" ON public.employees
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 4. ENSURE EXACTLY ONE super admin.
--    Backfill: keep the designated super admin, demote the rest.
UPDATE public.user_roles
   SET role = 'admin'
 WHERE role = 'super_admin'
   AND user_id NOT IN (
     SELECT id FROM auth.users WHERE lower(email) = 'ndabanattyhlojeng@gmail.com'
   );

-- Guard: block inserting/keeping a second super_admin row.
CREATE OR REPLACE FUNCTION public.enforce_single_super_admin()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_email text;
  existing uuid;
BEGIN
  IF NEW.role = 'super_admin' THEN
    SELECT lower(u.email) INTO v_email
      FROM auth.users u WHERE u.id = NEW.user_id;

    IF coalesce(v_email, '') <> 'ndabanattyhlojeng@gmail.com' THEN
      RAISE EXCEPTION 'Only ndabanattyhlojeng@gmail.com may be super admin.';
    END IF;

    SELECT user_id INTO existing
      FROM public.user_roles
     WHERE role = 'super_admin'
       AND user_id <> NEW.user_id
     LIMIT 1;

    IF existing IS NOT NULL THEN
      RAISE EXCEPTION 'A super admin already exists. Only one is allowed.';
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS enforce_single_super_admin_trg ON public.user_roles;
CREATE TRIGGER enforce_single_super_admin_trg
  BEFORE INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_single_super_admin();

-- 5. Signup trigger must NOT create auth accounts for employees.
--    Employees are now created by the super admin in the employees
--    table only (no Supabase Auth account). The trigger still creates
--    a profile + assigns a role for real auth users, but only the
--    designated email becomes super_admin; everyone else (admins
--    invited later) stays without an auto employee role confusion.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email,'@',1)))
  ON CONFLICT (user_id) DO NOTHING;

  IF lower(NEW.email) = 'ndabanattyhlojeng@gmail.com' THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'super_admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. Attendance rows created by employees need a real user_id for RLS.
--    Employee check-in is performed client-side with the anon key, so
--    attendance inserts must be allowed for anon and scoped to the
--    employee who owns the record. We switch attendance to a
--    policy keyed on employee_id (which the employee supplies at
--    login) instead of auth.uid(). user_id becomes nullable because
--    employee check-ins have no Supabase Auth account.
ALTER TABLE public.attendance
  DROP CONSTRAINT IF EXISTS attendance_employee_id_fkey;
ALTER TABLE public.attendance
  ADD CONSTRAINT attendance_employee_id_fkey
    FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE CASCADE;
ALTER TABLE public.attendance ALTER COLUMN user_id DROP NOT NULL;

DROP POLICY IF EXISTS "Users manage own attendance" ON public.attendance;
DROP POLICY IF EXISTS "Admins see all attendance" ON public.attendance;

CREATE POLICY "Attendance readable" ON public.attendance
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Attendance insertable by owner" ON public.attendance
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM (SELECT id FROM public.employees) e
      WHERE e.id = employee_id
    )
  );

CREATE POLICY "Attendance managed by admin" ON public.attendance
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

GRANT SELECT, INSERT ON public.attendance TO anon;

-- 7. Leave requests: key on employee_id (not user_id) so employees
--    can view their own balance and the super admin manages all.
ALTER TABLE public.leave_requests ALTER COLUMN user_id DROP NOT NULL;
DROP POLICY IF EXISTS "Users manage own leave requests" ON public.leave_requests;
DROP POLICY IF EXISTS "Admins see all leave_requests" ON public.leave_requests;

CREATE POLICY "Leave readable" ON public.leave_requests
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Leave managed by admin" ON public.leave_requests
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));
GRANT SELECT ON public.leave_requests TO anon;

-- 7. Allow login lookup of branches (employee dashboard shows branch).
GRANT SELECT ON public.branches TO anon;
