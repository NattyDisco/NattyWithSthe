-- ============================================================
-- COMPANY REGISTRATION: DEFERRED AUTH CREATION
-- ============================================================
-- This removes frontend auth signup from registration and stores
-- the admin credentials until the global owner approves the company.
-- This avoids auth email rate limits during registration.

-- 0. Ensure pgcrypto is available for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;

-- 1. Create table to hold pending company admin details
CREATE TABLE IF NOT EXISTS public.pending_company_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  email text NOT NULL,
  password_hash text NOT NULL,
  display_name text NOT NULL,
  phone text,
  job_title text DEFAULT 'Super Administrator',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pending_company_admins_company
  ON public.pending_company_admins(company_id);

CREATE INDEX IF NOT EXISTS idx_pending_company_admins_email
  ON public.pending_company_admins(email);

-- 2. Update register_company to NOT create auth user
DROP FUNCTION IF EXISTS public.register_company(text, text, text, text, text, text, text, text, text, text, text, text, integer);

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
BEGIN
  INSERT INTO public.companies (
    company_name, registration_number, country, city,
    currency, timezone, subscription_plan, max_employees,
    status
  ) VALUES (
    p_company_name, p_registration_number, p_country, p_city,
    p_currency, p_timezone, p_subscription_plan, p_max_employees,
    'pending_approval'
  )
  RETURNING id INTO new_company_id;

  INSERT INTO public.pending_company_admins (
    company_id, email, password_hash, display_name, phone, job_title
  ) VALUES (
    new_company_id,
    lower(p_admin_email),
    p_admin_password,
    p_admin_name,
    p_admin_phone,
    p_admin_job_title
  );

  RETURN new_company_id;
END;
$$;

-- 3. Update approve_company to return pending admin data; frontend creates auth user
CREATE OR REPLACE FUNCTION public.approve_company(
  p_company_id uuid,
  p_approved_by uuid,
  p_rejection_reason text DEFAULT NULL
)
RETURNS TABLE (
  company_id uuid,
  email text,
  display_name text,
  phone text,
  job_title text,
  password_hash text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  pending_admin record;
BEGIN
  UPDATE public.companies
  SET 
    status = 'active',
    approved_by = p_approved_by,
    approved_at = now(),
    rejection_reason = p_rejection_reason,
    updated_at = now()
  WHERE id = p_company_id;

  SELECT * INTO pending_admin
  FROM public.pending_company_admins
  WHERE company_id = p_company_id
  LIMIT 1;

  IF pending_admin IS NOT NULL THEN
    company_id := pending_admin.company_id;
    email := pending_admin.email;
    display_name := pending_admin.display_name;
    phone := pending_admin.phone;
    job_title := pending_admin.job_title;
    password_hash := pending_admin.password_hash;

    DELETE FROM public.pending_company_admins WHERE company_id = p_company_id;
  ELSE
    company_id := p_company_id;
    email := NULL;
    display_name := NULL;
    phone := NULL;
    job_title := NULL;
    password_hash := NULL;
  END IF;

  RETURN NEXT;
END;
$$;

-- 4. Update reject_company to clean up pending admin
CREATE OR REPLACE FUNCTION public.reject_company(
  p_company_id uuid,
  p_rejected_by uuid,
  p_rejection_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  UPDATE public.companies
  SET 
    status = 'rejected',
    approved_by = p_rejected_by,
    approved_at = now(),
    rejection_reason = p_rejection_reason,
    updated_at = now()
  WHERE id = p_company_id;

  DELETE FROM public.pending_company_admins WHERE company_id = p_company_id;
END;
$$;

-- 5. Grants
GRANT ALL ON public.pending_company_admins TO service_role;
GRANT SELECT, INSERT, DELETE ON public.pending_company_admins TO authenticated;

-- 6. RLS for pending_company_admins
ALTER TABLE public.pending_company_admins ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anon insert pending admins" ON public.pending_company_admins;
DROP POLICY IF EXISTS "Allow authenticated read pending admins" ON public.pending_company_admins;
DROP POLICY IF EXISTS "Allow authenticated delete pending admins" ON public.pending_company_admins;

CREATE POLICY "Allow anon insert pending admins" ON public.pending_company_admins
  FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Allow authenticated read pending admins" ON public.pending_company_admins
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated delete pending admins" ON public.pending_company_admins
  FOR DELETE TO authenticated USING (true);

-- 7. Re-apply company status constraint if it was broken
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'status') THEN
    ALTER TABLE public.companies DROP CONSTRAINT IF EXISTS companies_status_check;
    ALTER TABLE public.companies ADD CONSTRAINT companies_status_check CHECK (status IN ('pending_approval', 'active', 'rejected', 'inactive'));
  END IF;
END $$;
