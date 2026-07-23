-- ============================================================
-- REPAIR: Admin sees all data + ensure every user has a role
-- Idempotent & safe. Run in Supabase SQL Editor (bypasses RLS).
-- Project: xlxwgtkslqusazhpzlqq (NattyWithSthe)
-- ============================================================

-- 1. Ensure role infrastructure exists (idempotent)
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('super_admin','admin','manager','employee');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role)
$$;

CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role IN ('admin','super_admin'))
$$;

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own roles" ON public.user_roles;
CREATE POLICY "Users view own roles" ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "Admins manage roles" ON public.user_roles;
CREATE POLICY "Admins manage roles" ON public.user_roles FOR ALL TO authenticated
  USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

-- 2. Admin "see all" policies on every business table (additive; OR'd with existing per-user policies)
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'profiles','employees','attendance','leave_requests','documents',
    'products','tasks','announcements','sales','vip_customers','vip_transactions'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Admins see all %1$I" ON public.%1$I;', t);
    EXECUTE format(
      'CREATE POLICY "Admins see all %1$I" ON public.%1$I FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));',
      t
    );
  END LOOP;

  -- sale_items has no direct user_id; key off the parent sale
  DROP POLICY IF EXISTS "Admins see all sale_items" ON public.sale_items;
  CREATE POLICY "Admins see all sale_items" ON public.sale_items FOR ALL TO authenticated
    USING (sale_id IN (SELECT id FROM public.sales WHERE public.is_admin(auth.uid())))
    WITH CHECK (sale_id IN (SELECT id FROM public.sales WHERE public.is_admin(auth.uid())));
END $$;

-- 3. Promote the super admin & backfill missing roles
INSERT INTO public.user_roles(user_id, role)
SELECT id, 'super_admin'::public.app_role
FROM auth.users WHERE lower(email) = 'ndabanattyhlojeng@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;

INSERT INTO public.user_roles(user_id, role)
SELECT id, 'employee'::public.app_role
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id)
ON CONFLICT (user_id, role) DO NOTHING;

-- 4. Make the new-user trigger deterministic (admins assigned only to the super-admin email)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email,'@',1)))
  ON CONFLICT (user_id) DO NOTHING;

  IF lower(NEW.email) = 'ndabanattyhlojeng@gmail.com' THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'super_admin') ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'employee') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5. Verification (run after; review the numbers)
-- SELECT (SELECT count(*) FROM auth.users) AS total_auth_users;
-- SELECT count(*) AS users_with_no_role FROM auth.users u
--   WHERE NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id);
-- SELECT u.email, r.role FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id
--   WHERE lower(u.email) = 'ndabanattyhlojeng@gmail.com';
-- SELECT count(*) AS total_employees FROM public.employees;
